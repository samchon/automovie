import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { boundNumber } from "./boundNumber";
import { halveMeasure } from "./halveMeasure";
import { instantRange } from "./instantRange";
import { sampleMeasure } from "./sampleMeasure";
import { sampleSeen } from "./sampleSeen";
import { seenSeconds } from "./seenSeconds";
import { traceSource } from "./traceSource";

describe("seenSeconds", (): void => {
  test("each source measures both signs of zero once per side and forgets them when replaced", () => {
    let calls = 0;
    for (const revision of [0, 1]) {
      const source = sampleSeen((second, side) => {
        ++calls;
        return instantRange(4 * revision + (side === "left" ? 2 : 0) + Number(Object.is(second, -0)));
      });
      for (const side of ["left", "right"] as const)
        for (const second of [0, -0, 0, -0]) {
          const value = source.read(second, side);
          assert.ok(value.type === "range");
          assert.equal(value.first, 4 * revision + (side === "left" ? 2 : 0) + Number(Object.is(second, -0)));
        }
      assert.equal(calls, 4 * (revision + 1));
    }
  });

  test("reports one sampled answer per cut without losing refined peaks, margins or end states", (): void => {
    const cut: number = 1 / 64;
    // A parabola on each side of a jump. Halving once puts the peak at a child midpoint.
    for (const upper of [3, 0]) {
      let reads: number = 0;
      const source = {
        unit: "m" as const, cuts: [cut],
        ...sampleSeen((second, side) => {
          ++reads;
          const offset: number = second > cut || (second === cut && side === "right") ? 1 : 0;
          const delta: number = second / cut - offset - 1 / 4;
          return instantRange(offset + 1 - delta * delta, Float64Array.of(offset, delta));
        }),
      };
      const parts = halveMeasure(source, { start: 0, end: 2 * cut }, {
        least: boundNumber(-1), most: boundNumber(upper), tolerance: 0,
      }, 1 / 16, cut / 4);
      assert.equal(parts.length, 2);
      // A parent reads its ends and its middle, and its children only their own middles and the middle from the left.
      assert.equal(reads, 2 * 6);
      for (const [index, { interval, value, keeps, above, below }] of parts.entries()) {
        assert.deepEqual(interval, { start: index * cut, end: (index + 1) * cut });
        assert.equal(keeps, upper === 3);
        assert.ok(value.type === "range" && value.by === "samples");
        assert.deepEqual(value.samples?.map(([t]) => t), [0, 1, 2, 3, 4].map((i) => (index + i / 4) * cut));
        assert.equal(value.most, index + 1);
        assert.equal(value.least, index + 7 / 16);
        assert.equal(value.first, index + 15 / 16);
        assert.equal(value.last, value.least);
        assert.equal(above?.least, value.least + 1);
        assert.equal(below?.least, upper - value.most);
        assert.deepEqual(value.state, Float64Array.of(index, 3 / 4));
      }
    }
  });

  test("refines a sampled reversal according to resolution and keeps the sampled verdict", (): void => {
    const source = {
      unit: "m" as const, cuts: [],
      ...sampleSeen((second) => {
        const delta: number = second / 0.02 - 0.25;
        return instantRange(1 - delta * delta);
      }),
    };
    const interval = { start: 0, end: 0.02 };
    const question = { least: null, most: boundNumber(0.97), tolerance: 0 };
    const parts = halveMeasure(source, interval, question, 0.001, 0.0001);
    assert.ok(parts.some(({ keeps, value }) => keeps === false && value.type === "range" && value.by === "samples" && value.most >= 1));
    const coarse = halveMeasure(source, interval, null, 1, 0.0001);
    assert.equal(coarse.length, 1);
    assert.ok(halveMeasure(source, interval, null, 0.001, 0.0001).length > coarse.length);
  });

  test("a picture is measured once from each side, however often its part is halved", (): void => {
    const asked: string[] = [];
    const measure = (second: number, side: AutoMovieCompilerSide): IMeasureRange => {
      asked.push(`${side} ${second}`);
      return instantRange(8 * second * second);
    };
    const ask = (sampler: Pick<IMeasureSource, "enclose" | "read">) => {
      asked.length = 0;
      const parts = halveMeasure({ unit: "m", cuts: [], ...sampler }, { start: 0, end: 1 }, null, 0.0002, 0.001);
      return { parts, asked: asked.length, seconds: new Set(asked).size };
    };
    const once = ask(sampleSeen(measure));
    const again = ask({ read: measure, enclose: (start, end) => sampleMeasure(measure, start, end, null) });
    assert.deepEqual(once.parts, again.parts);
    assert.equal(once.asked, once.seconds);
    assert.equal(once.seconds, again.seconds);
    assert.ok(again.asked > 2 * once.asked,`${again.asked} readings of ${once.asked} seconds`);
  });

  test("a trace cannot discard a measured peak between its quarter points", (): void => {
    const source = {
      unit: "m" as const, cuts: [],
      ...sampleSeen((second) => instantRange(Math.max(0, 1 - Math.abs(second - 0.125) * 8))),
    };
    const { curve, error } = traceSource(source, null, { start: 0, end: 1 }, 0.01, 0.001);
    assert.ok(curve && error <= 0.01);
    const at: number = curve.times.indexOf(0.125);
    assert.ok(at >= 0 && Math.abs(curve.coefficients[4 * at]! - 1) <= 0.01);
  });

  test("holds both ends, the knots inside, the middles between them and every picture of 30 a second", (): void => {
    const interval = { start: 0.31, end: 1.234 };
    const seconds = seenSeconds(interval, [0.5001, 0.1, 0.495, 2]);
    assert.deepEqual([seconds[0], seconds.at(-1)], [0.31, 1.234]);
    assert.ok(seconds.includes(0.5001) && !seconds.includes(0.1));
    for (const wanted of [(0.31 + 0.495) / 2, (0.495 + 0.5001) / 2, (0.5001 + 1.234) / 2])
      assert.ok(seconds.some((one) => Math.abs(one - wanted) < 1e-9), `${wanted}`);
    assert.ok(seconds.every((one, index) => index === 0 || one > seconds[index - 1]!));
    for (let frame: number = Math.ceil(interval.start * 30); frame < interval.end * 30; ++frame)
      assert.ok(seconds.some((one) => Math.abs(one - frame / 30) < 1e-9), `${frame}`);
  });

  test("a single second is read once", (): void => {
    assert.deepEqual(seenSeconds({ start: 2, end: 2 }, []), [2]);
  });

  test("Round 2 P0 #1: keeps exact 3*FRAME_STEP when start/FRAME_STEP rounds to 3 and when midpoint lies 5e-10 away", (): void => {
    const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
    const threeFrames: number = 3 * frameStep;
    const t: number = 0.09999999999999999;
    assert.equal(Math.floor(t / frameStep), 3);
    assert.ok(threeFrames > t);

    const nearStart: readonly number[] = seenSeconds({ start: t, end: 0.15 }, []);
    assert.ok(
      nearStart.includes(threeFrames),
      `expected exact 3*FRAME_STEP (${threeFrames}) in seenSeconds([${t}, 0.15])`,
    );
    assert.ok(nearStart.every((one, i) => i === 0 || one > nearStart[i - 1]!));

    // Midpoint 5e-10 away from 3*FRAME_STEP must keep the exact film frame, never suppress it as SAME.
    const halfSpan: number = 0.01;
    const nearMid: readonly number[] = seenSeconds(
      {
        start: threeFrames - halfSpan + 1e-9,
        end: threeFrames + halfSpan,
      },
      [],
    );
    assert.ok(
      nearMid.includes(threeFrames),
      `expected exact 3*FRAME_STEP when midpoint is 5e-10 away`,
    );
    assert.ok(nearMid.every((one, i) => i === 0 || one > nearMid[i - 1]!));
  });
});
