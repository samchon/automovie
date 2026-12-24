import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keepRange } from "./keepRange";

const { cubicRange, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

/** End of the range. */
const LEAST: number = -20;

describe("A coordinate that leaves its range between two solved seconds", (): void => {
  test("rests at the end of the range where nothing reads it, however far it went", (): void => {
    assert.ok(lowestOf(keepRange(dipOf(3), LEAST, 40, () => false, 0.001)) >= LEAST - 1e-11);
  });

  test("rests there too where something reads it and it went no further than its tolerance", (): void => {
    const curve: IAutoMovieStagedCurve = dipOf(0.0005);
    const kept: IAutoMovieStagedCurve = keepRange(curve, LEAST, 40, () => true, 0.001);
    assert.ok(lowestOf(curve) < LEAST - 0.0004);
    assert.ok(lowestOf(kept) >= LEAST - 1e-11);
    // Both ends keep their values.
    assert.deepEqual([kept.times[0], kept.times.at(-1)], [0, 1]);
    assert.equal(kept.coefficients[0], curve.coefficients[0]);
  });

  test("is left for a solve where something reads it and it went further", (): void => {
    const curve: IAutoMovieStagedCurve = dipOf(0.0005);
    assert.equal(keepRange(curve, LEAST, 40, () => true, 0.0001), curve);
  });
});

/** A parabola over one second that begins and ends as far inside the range as it leaves it in the middle. */
function dipOf(depth: number): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(4);
  writeCubicPiece(coefficients, 0, 1, LEAST + depth, -8 * depth, LEAST + depth, 8 * depth);
  return { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients };
}

function lowestOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  return Array.from(times.slice(1), (end, piece) => cubicRange(coefficients, 4 * piece, 0, end - times[piece]!).least).reduce((a, b) => Math.min(a, b));
}
