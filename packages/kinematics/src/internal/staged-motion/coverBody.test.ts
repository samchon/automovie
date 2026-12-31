import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedSchedule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ReportFinding } from "./ReportFinding";
import { coverBody } from "./coverBody";
import { holdValue } from "./holdValue";

const { staging, schedule } = timeStaging({
  ...TRIAL_SETTING, id: "cover", end: atMoment("end"),
  bodies: [placeBody("one", createBlockRig({
    id: "one", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
  }), { place: TRIAL_ORIGIN })],
  statements: [momentAt("end", 1)],
});

/** A schedule with one phase for each second. */
const secondsLong = (count: number): IAutoMovieResolvedSchedule => ({
  ...schedule, phases: Array.from({ length: count }, (_, i) => ({ ...schedule.phases[0]!, interval: { start: i, end: i + 1 } })),
});

const hold = (phase: number, holder: number): AutoMovieKinematicsHolderReading.IHeld =>
  ({ body: 0, phase, holder, relations: new Int32Array() });

/** Curves that keep the root of the block where it is. */
const stand = (start: number, end: number, holder: number = -1): IAutoMovieResolvedPieces => {
  const interval: IAutoMovieMotionInterval = { start, end };
  return {
    body: 0, interval, holder, coordinates: [], still: new Float64Array(),
    place: holdValue("place", [0, 0, 0], interval), attitude: holdValue("attitude", [0, 0, 0, 1], interval),
  };
};

/** Cover a body and list the findings about the frame of its root by the second of the entry. */
function cover(
  clock: IAutoMovieResolvedSchedule, last: number,
  entries: readonly IAutoMovieResolvedPieces[], held: readonly AutoMovieKinematicsHolderReading.IHeld[],
) {
  const findings: Parameters<ReportFinding>[0][] = [];
  const covered = coverBody(staging, clock, last, 0, { start: 0, end: last }, entries, held, (finding) => { findings.push(finding); });
  return { covered, findings, frames: findings.filter(({ fix }) => fix?.includes("holder of its phase")) };
}

describe("The entries of one body against its holders", (): void => {
  test.each([32, 64])("%i entries go through the phases one time", (count): void => {
    let reads = 0;
    const clock = secondsLong(count);
    const phases = new Proxy(clock.phases, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const entries = clock.phases.map(({ interval: { start, end } }) => stand(start, end));
    const sound = cover({ ...clock, phases }, count, entries, entries.map((_, phase) => hold(phase, -1)));
    assert.deepEqual(sound.findings, []);
    // Sound entries are given back as they came.
    assert.ok(sound.covered.length === count && sound.covered.every((entry, i) => entry === entries[i]));
    // Each entry looks at its own phase, at the two that touch it and at the one behind those.
    assert.ok(reads <= 8 * count, `${reads} phases read`);
    assert.ok(count * count > 8 * count);

    const foreign = count - 3;
    const { frames, findings } = cover(clock, count, entries, entries.map((_, phase) => hold(phase, phase === foreign ? 0 : -1)));
    assert.equal(findings.length, 1);
    assert.deepEqual(frames.map(({ value }) => value), [[-1, 0]]);
    assert.ok(frames[0]!.reason.includes(`at ${foreign} s`));
  });

  test("entries that overlap, touch, last longer or have no length find the first other holder of their time", (): void => {
    const count = 6;
    const clock = secondsLong(count);
    const holders = [-1, 0, 0, -1, 0, -1];
    const held = holders.map((holder, phase) => hold(phase, holder));
    const spans = [[0, 1], [0, 5], [1, 1], [1, 3], [1.5, 2.5], [2, 4], [3, 4], [3.5, 6], [5, 6]] as const;
    for (const last of [6, 4.5])
      for (const holder of [-1, 0]) {
        const entries = spans.map(([start, end]) => stand(start, Math.min(end, last), holder)).filter(({ interval }) => interval.start <= interval.end);
        const expected = entries.flatMap(({ interval: { start, end } }) => {
          // Two times share more than an end, or are the same one.
          const other = holders.find((one, phase) => {
            const until = Math.min(phase + 1, last);
            return one !== holder && ((phase < end && start < until) || (phase === start && until === end));
          });
          return other === undefined ? [] : [[start, holder, other]];
        });
        assert.ok(expected.length > 0 && expected.length < entries.length);
        const { frames } = cover(clock, last, entries, held);
        assert.deepEqual(frames.map(({ value, reason }) => [Number(/at ([\d.]+) s/.exec(reason)![1]), ...value as number[]]), expected);
      }
  });

  test("a body without a phase of its own is held by nobody", (): void => {
    const { frames, covered } = cover(secondsLong(2), 2, [stand(0, 2)], []);
    assert.deepEqual(frames, []);
    assert.equal(covered.length, 1);
  });
});
