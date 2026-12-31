import type { IAutoMovieExportOutcome } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createTake } from "../../test/export/createTake";
import { measureTrack } from "./measureTrack";

type Measured = Extract<IAutoMovieExportOutcome["evidence"][number], { type: "measured" }>;

function evidence(outcome: IAutoMovieExportOutcome | undefined): Measured {
  const row: IAutoMovieExportOutcome["evidence"][number] | undefined = outcome?.evidence[0];
  assert.ok(row?.type === "measured");
  return row;
}

describe("measuring a written channel", (): void => {
  test("finds the greatest error of a sampled curve between its keys", (): void => {
    // A chord of t² over a quarter second lies 1/64 above the curve at its middle.
    const { take } = createTake({ path: "translation", times: [0, 0.25, 0.5, 0.75, 1], interpolation: "sampled" },
      [0, 0.25, 0.5, 0.75, 1, 0.125, 0.375, 0.625, 0.875], (time): number[] => [time * time, 0, 0]);
    const { outcomes, finding } = measureTrack(take, 0);
    assert.equal(finding, null);
    assert.deepEqual(outcomes.map(({ feature, status }) => [feature, status]), [["timing", "preserved"], ["animation", "baked"]]);
    assert.deepEqual(outcomes[1]!.source, ["clip", "move", "model", "rig", "translation"]);
    assert.equal(evidence(outcomes[1]).maximum, 1 / 64);
    assert.equal(evidence(outcomes[1]).bound, null);
  });

  test("divides the polynomial of a cubic turn by its length", (): void => {
    // From rest to a half turn about +Y. The outgoing rate is 1.5 per second, the incoming one zero.
    const rate: number = 1.5;
    const play = (middle?: number[]): ReturnType<typeof measureTrack> => measureTrack(createTake({
      path: "rotation", times: [0, 1], interpolation: "CUBICSPLINE", derivative: (time): number[] => [0, time ? 0 : rate, 0, 0],
    }, [0, 0.5, 1], (time): number[] => {
      if (time === 0.5 && middle) return middle;
      const v: number = 1 - time;
      const y: number = time * time * (1 + 2 * v) + v * v * time * rate;
      const w: number = v * v * (1 + 2 * time);
      const length: number = Math.hypot(y, w);
      return [0, y / length, 0, w / length];
    }).take, 0);
    assert.equal(play().finding, null);
    // The arc between the same knots turns 90 degrees at the half. The curve does not.
    const bent = play([0, Math.SQRT1_2, 0, Math.SQRT1_2]).finding;
    assert.deepEqual([bent?.kind, bent?.value], ["binding", 0.5]);
  });

  test("does not hold the rounding of a file against the declared cubic", (): void => {
    const rate: number = 0.7;
    const { take } = createTake({
      path: "translation", times: [0, 0.1, 1], interpolation: "CUBICSPLINE", derivative: (): number[] => [rate, 0, 0],
    }, [0, 0.1, 1, 0.5], (time): number[] => [rate * time, 0, 0]);
    const { outcomes, finding } = measureTrack(take, 0);
    assert.equal(finding, null);
    assert.equal(outcomes[0]!.status, "approximated");
    // Two values below one each round by at most 2^-25, and a knot moves by less than 2^-27 seconds.
    const { maximum } = evidence(outcomes[1]);
    assert.ok(maximum > 0 && maximum <= 1 / 8388608);
  });

  test("tells a source that contradicts itself and states the difference", (): void => {
    for (const at of [0.1, 0.5]) {
      const { take } = createTake({ path: "translation", times: [0, 1], interpolation: "LINEAR" }, [0, at, 1],
        (time): number[] => [at === 0.1 ? 1 - time + 3 * time : time * time, 0, 0]);
      const { outcomes, finding } = measureTrack(take, 0);
      assert.deepEqual(finding && [finding.kind, finding.value], at === 0.1 ? null : ["binding", 0.5]);
      const { maximum, witness } = evidence(outcomes[1]);
      assert.equal(maximum, at === 0.1 ? Number.EPSILON : 0.25);
      assert.deepEqual(witness.slice(0, 4), ["observed-curve", "LINEAR", "local-second", String(at)]);
    }
  });

  test("compares a sampled source with its own answer where rounding moved a key off its second", (): void => {
    // The seconds 3.1 and 3.4 less 3 do not give 3.1 and 3.4 again when 3 is added.
    const start: number = 3;
    const times: number[] = [start, 3.1, 3.4, 4];
    const moved: number[] = times.map((time): number => start + Math.fround(time - start));
    const { take } = createTake({ path: "translation", times, interpolation: "sampled" },
      [...times, ...moved.slice(1, 3)], (time): number[] => [time, 0, 0]);
    const { outcomes, finding } = measureTrack(take, 0);
    assert.equal(finding, null);
    // A key moves by at most 2^-26 seconds at one metre per second, and its value rounds by at most 2^-23.
    const { maximum } = evidence(outcomes[1]);
    assert.ok(maximum > 0 && maximum <= 1 / 67108864 + 1 / 8388608);
  });

  test("states one instant as it is written", (): void => {
    const { take } = createTake({ path: "translation", times: [2], interpolation: "LINEAR" }, [2], (): number[] => [1, 2, 3]);
    const { outcomes } = measureTrack({ ...take, snapshot: true }, 0);
    assert.deepEqual(outcomes.map(({ feature, status }) => [feature, status]), [["animation", "baked"]]);
    assert.deepEqual(evidence(outcomes[0]).witness, ["local-second", "2"]);
  });

  test("packs track data directly into Float32Array without per-key flatMap allocations", (): void => {
    const times: number[] = Array.from({ length: 40 }, (_: unknown, i: number): number => i * 0.25);
    const { take } = createTake(
      { path: "translation", times, interpolation: "LINEAR" },
      times,
      (time: number): number[] => [time, -time, time * 0.5],
    );
    let flatMapReads: number = 0;
    const baseTrack = take.tracks[0]!;
    const baseChannel = baseTrack.channels[0]!;
    const countedTimes: readonly number[] = new Proxy(baseChannel.times, {
      get(target: readonly number[], prop: string | symbol): unknown {
        if (prop === "flatMap") ++flatMapReads;
        return Reflect.get(target, prop);
      },
    });
    const countedChannels = new Proxy(
      [{ ...baseChannel, times: countedTimes }],
      {
        get(target, prop: string | symbol): unknown {
          if (prop === "flatMap") ++flatMapReads;
          return Reflect.get(target, prop);
        },
      },
    );
    const { outcomes, finding } = measureTrack(
      {
        ...take,
        tracks: [{ ...baseTrack, channels: countedChannels }],
      },
      0,
    );
    assert.equal(finding, null);
    assert.equal(outcomes[1]!.status, "preserved");
    assert.equal(flatMapReads, 0);
  });
});
