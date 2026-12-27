import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { curveState } from "./curveState";

test("a curve has the values and rates of its playback at every second, and no force outside its times", (): void => {
  const curve: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: Float64Array.of(0, 1, 3),
    coefficients: Float64Array.of(
      0, 1, 2, -1, 5, 0, -3, 1, 7, 0, 0, 0,
      2, 2, -1, 0.25, 3, -3, 0, 0.5, 7, 0, 0, 0,
    ),
  };
  for (const own of [curve, { ...curve, repeats: { count: 3, rise: Float64Array.of(4, -2, 1) } }])
    for (const second of [-1, 0, 0.4, 1, 2.5, 3, 4, 7.25, 9, 12])
      for (const side of ["left", "right"] as const) {
        const [values, rates]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(own, second, side, values, rates);
        const [value, rate, force] = curveState(own, second, side);
        assert.deepEqual([value, rate], [values, rates], `${second} s from the ${side}`);
        if (second < 0 || second > 9) assert.deepEqual(force, new Float64Array(3));
      }
  // Twice the square and six times the cube of the pieces.
  assert.deepEqual(curveState(curve, 0.5, "right")[2], Float64Array.of(4 - 3, -6 + 3, 0));
  assert.deepEqual(curveState(curve, 1, "left")[2], Float64Array.of(4 - 6, -6 + 6, 0));
  assert.deepEqual(curveState(curve, 1, "right")[2], Float64Array.of(-2, 0, 0));
});
