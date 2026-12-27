import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { curveKnots } from "../motion-measuring/curveKnots";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { playSquat } from "../test/playSquat";
import { relateBodies } from "../test/relateBodies";
import { listCurveKnots } from "./listCurveKnots";
import { listMovementKnots } from "./listMovementKnots";

function repeating(times: Float64Array, count: number): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.of(0, 1, 0, 0, times[1]! - times[0]!, 1, 0, 0),
    repeats: { count, rise: Float64Array.of(times[2]! - times[0]!) },
  };
}

test("a window keeps both roundings at the seam and the side used for a measurement", (): void => {
  const times = Float64Array.of(0.1, 0.15, 0.3);
  const curve = repeating(times, 64);
  const passes = Array.from({ length: 64 }, (_, pass) =>
    Array.from(times, (time) => time + pass * (0.3 - 0.1)));
  const all = passes.flat();
  const single = passes.flatMap((one, pass) => pass === 0 ? one : one.slice(1));
  for (const start of [0, ...all])
    for (const end of [start - 0.01, start, start + 0.2, 14]) {
      assert.deepEqual(listCurveKnots(curve, start, end), all.filter((t) => start <= t && t <= end));
      assert.deepEqual(curveKnots(curve, { start, end }), single.filter((t) => start < t && t < end));
    }
});

test("support and report find a single knot in the last pass without reading earlier passes", (): void => {
  for (const count of [32, 64]) {
    const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: count, relations: [] });
    let reads: number = 0;
    const curve = repeating(new Proxy(Float64Array.of(0, 0.5, 1), {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, target);
      },
    }), count);
    const interval = { start: count - 0.75, end: count - 0.25 };
    reads = 0;
    assert.deepEqual(listMovementKnots(staging, [], Int32Array.of(0), [curve], interval),
      [interval.start, count - 0.5, interval.end]);
    assert.ok(reads <= 3 * Math.log2(count) + 20, String(reads));
    reads = 0;
    assert.deepEqual(curveKnots(curve, interval), [count - 0.5]);
    assert.ok(reads <= 3 * Math.log2(count) + 20, String(reads));
  }
});

test("movement knots keep a short force at a late clock and each side of a slide", (): void => {
  const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: 8, relations: [] });
  for (const start of [0, 9_007_199_254_740_992]) {
    const interval = { start, end: start + 8 };
    const curve = repeating(Float64Array.of(start, start + 2, start + 6), 1);
    const transition = start + 4;
    assert.deepEqual(listMovementKnots(staging, [], Int32Array.of(0), [curve], interval,
      [transition, transition, start + 2]), [start, start + 2, transition, start + 6, start + 8]);
  }
});

test("one narrow window of a holder does not read a whole pass or its rise", (): void => {
  const { staging, motion, pieces, statementAt } = createContext(playSquat(), null);
  const holder = statementAt(motion.relations[0]!.statement);
  for (const count of [1024, 2048]) {
    let reads: number = 0;
    const times = new Proxy(Float64Array.from({ length: count + 1 }, (_, i) => i / count), {
      get(target, key) {
        if (key !== "length") ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times, coefficients: new Float64Array(12 * count),
      repeats: { count: 2, get rise(): Float64Array { throw new Error("Knot times do not depend on the rise."); } },
    };
    const held = pieces.map((one) => one.body === 0 ? { ...one, place } : { ...one, holder });
    for (const centre of [0.25, 0.5, 1.75]) {
      const interval = { start: centre - 0.5 / count, end: centre + 0.5 / count };
      reads = 0;
      assert.deepEqual(listMovementKnots(staging, held, Int32Array.of(1), [], interval),
        [interval.start, centre, interval.end]);
      assert.ok(reads <= 4 * Math.log2(count) + 20, String(reads));
      reads = 0;
      assert.deepEqual(curveKnots(place, interval), [centre]);
      assert.ok(reads <= 4 * Math.log2(count) + 20, String(reads));
      assert.deepEqual(curveKnots(place, { start: 2, end: 3 }), []);
    }
  }
});
