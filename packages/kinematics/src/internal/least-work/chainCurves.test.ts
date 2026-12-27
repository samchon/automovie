import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chainCurves } from "./chainCurves";

function slide(start: number, end: number): IAutoMovieStagedCurve {
  return { kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(start, 1, 0, 0) };
}

test.each([32, 64])("a chain of %d adjacent pieces needs no intermediate list or new time covers", (count) => {
  let reads = 0;
  const curves = Array.from({ length: count }, (_, i) => ({
    ...slide(i, i + 1),
    get repeats(): undefined {
      ++reads;
      return undefined;
    },
  }));
  const joined = chainCurves(curves);
  // One check per piece plus copying metadata of the first curve.
  assert.ok(reads >= count && reads <= count + 1);
  assert.deepEqual(joined.times, Float64Array.from({ length: count + 1 }, (_, i) => i));
  assert.deepEqual(joined.coefficients, Float64Array.from({ length: count * 4 }, (_, i) =>
    i % 4 === 0 ? i / 4 : Number(i % 4 === 1)));
  assert.equal(chainCurves([curves[0]!]), curves[0]);
});

test("repeats are expanded up to the next start, an overlap ends there and a gap stands", () => {
  const first = { ...slide(0, 1), repeats: { count: 8, rise: Float64Array.of(1) } };
  const joined = chainCurves([first, slide(2, 5), slide(3, 4), slide(6, 7)]);
  assert.deepEqual(joined.times, Float64Array.of(0, 1, 2, 3, 4, 6, 7));
  assert.deepEqual(joined.coefficients, Float64Array.of(
    0, 1, 0, 0, 1, 1, 0, 0, 2, 1, 0, 0, 3, 1, 0, 0, 4, 0, 0, 0, 6, 1, 0, 0,
  ));
  assert.equal(joined.repeats, undefined);
});
