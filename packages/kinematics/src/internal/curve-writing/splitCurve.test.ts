import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { joinKnots } from "./joinKnots";
import { splitCurve } from "./splitCurve";
import { standCurve } from "./standCurve";

/** Two pieces that meet with another rate on each side. */
const BENT: IAutoMovieStagedCurve = {
  kind: "place", width: 3, times: Float64Array.of(1, 2, 4),
  coefficients: Float64Array.of(1, 2, 3, 4, 0, 1, 0, 0, 5, 0, 0, 0, 10, -1, 0, 0.5, 1, 1, 1, 1, 5, 0, 0, 0),
};
const LEVEL: IAutoMovieStagedCurve = standCurve("attitude", [0, 0, 0, 1], { start: 1, end: 4 });

function read(curve: IAutoMovieStagedCurve, second: number, side: AutoMovieCompilerSide): readonly number[] {
  const values: Float64Array = new Float64Array(curve.width);
  const rates: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates);
  return [...values, ...rates];
}

describe("Knots of a curve", (): void => {
  test("a new knot changes no value and no rate", (): void => {
    const split: IAutoMovieStagedCurve = splitCurve(BENT, [3.5, 1.25, 0, 9, 2]);
    assert.deepEqual(Array.from(split.times), [1, 1.25, 2, 3.5, 4]);
    for (const second of [1, 1.1, 1.25, 1.9, 2, 2.2, 3.5, 3.7, 4])
      for (const side of ["left", "right"] as const)
        // The numbers are below 50, and each one is evaluated twice.
        read(split, second, side).forEach((value, at) => near(value, read(BENT, second, side)[at]!, 1e-12, `${at} at ${second} s from the ${side}`));
    assert.equal(splitCurve(BENT, [1, 2]), BENT);
  });

  test("place and attitude get one set of knots, and what stands one piece", (): void => {
    const joined = joinKnots({ place: BENT, attitude: LEVEL });
    assert.deepEqual(Array.from(joined.attitude.times), Array.from(joined.place.times));
    const still = joinKnots({ place: splitCurve(standCurve("place", [3, 4, 5], { start: 1, end: 4 }), [2, 3]), attitude: LEVEL });
    assert.deepEqual([Array.from(still.place.times), Array.from(still.attitude.times)], [[1, 4], [1, 4]]);
    assert.deepEqual(read(still.place, 2, "left"), [3, 4, 5, 0, 0, 0]);
  });
});
