import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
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

test.each([0, 2])("a final pass rises by %d and keeps both rates at every turn", (rise) => {
  const last: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(1, 1.5, 2),
    coefficients: Float64Array.of(1, 2, 0, 0, 2, 2 * (rise - 1), 0, 0),
    repeats: { count: 5, rise: Float64Array.of(rise) },
  };
  assert.equal(chainCurves([last]), last);
  const joined = chainCurves([slide(0, 1), last]);
  assert.equal(joined.repeats, undefined);
  assert.deepEqual(joined.times, Float64Array.of(0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6));
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  for (let pass = 4; pass >= 0; --pass) {
    for (const side of ["left", "right"] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(joined, 1.5 + pass, side, value, rate);
      assert.equal(value[0], 2 + pass * rise);
      assert.equal(rate[0], side === "left" ? 2 : 2 * (rise - 1));
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(joined, 2 + pass, side, value, rate);
      assert.equal(value[0], 1 + (pass + 1) * rise);
      assert.equal(rate[0], side === "left" ? 2 * (rise - 1) : pass === 4 ? 0 : 2);
    }
  }
});
