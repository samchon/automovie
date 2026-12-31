import assert from "node:assert/strict";
import { test } from "vitest";

import { cutCurve } from "../curve-writing/cutCurve";
import { joinTiming } from "./joinTiming";

test.each([100_000, 200_000])("cutting and rejoining %i quadratic pieces preserves every knot and derivative", (count) => {
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const coefficients = new Float64Array(4 * count);
  for (let i = 0; i < count; ++i) {
    coefficients[4 * i] = i * i;
    coefficients[4 * i + 1] = 2 * i;
    coefficients[4 * i + 2] = 1;
  }
  const source = { kind: "scalar", width: 1, times, coefficients } as const;
  let reads = 0;
  const split = count / 2;
  const parts = [[0.5, split], [split, count - 0.5]].map(([from, to]) => {
    const cut = cutCurve(source, from!, to!);
    const local = Array.from(cut.times, (second) => second - from!);
    const values = Array.from(cut.coefficients);
    return {
      get times() { ++reads; return local; },
      get coefficients() { ++reads; return values; },
    };
  });
  const { progress, duration } = joinTiming(parts, [], null, null, null);
  assert.equal(duration, count - 1);
  assert.ok(reads > 0 && reads <= 10 * count + 4, `${reads} input array reads`);
  const expected = times.map((second) => second - 0.5);
  expected[0] = 0;
  expected[count] = duration;
  assert.deepEqual(progress.times, expected);
  const shifted = coefficients.slice();
  shifted[0] = 0.25;
  shifted[1] = 1;
  assert.deepEqual(progress.coefficients, shifted);
});
