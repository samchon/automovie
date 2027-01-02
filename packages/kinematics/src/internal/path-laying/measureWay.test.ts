import { observeWork } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureWay } from "./measureWay";

/** A way of one piece of a second, with the four powers of x, y and z. */
const pieceOf = (...coefficients: readonly number[]): IAutoMovieStagedCurve =>
  ({ times: Float64Array.of(0, 1), coefficients: Float64Array.from(coefficients), width: 3 }) as unknown as IAutoMovieStagedCurve;

/** Metres of the one piece, whose closed form leaves no more than the rounding of its terms. */
const lengthOf = (curve: IAutoMovieStagedCurve): number => {
  const { metres, difference } = measureWay(curve, 1);
  assert.ok(difference < 1e-12, `the bound ${difference} m is no rounding`);
  return metres[1]!;
};

describe("measureWay", () => {
  test("sums a way that goes forth and back on one line", () => {
    // Along (3, 4), of length 5, the way goes s - s^2: a quarter forth and a quarter back.
    const curve = pieceOf(
      0, 3, -3, 0,
      0, 4, -4, 0,
      0, 0, 0, 0,
    );
    assert.equal(lengthOf(curve), 2.5);
  });

  test("keeps a tiny exact line within a femtometre", () => {
    // Along (1, 1), x = y = 1e-6 (t + t^2), whose length is 2e-6 sqrt 2.
    const curve = pieceOf(
      0, 1e-6, 1e-6, 0,
      0, 1e-6, 1e-6, 0,
      0, 0, 0, 0,
    );
    const { metres, difference } = measureWay(curve, 1e-15);
    assert.ok(difference < 1e-15, `the bound ${difference} m is no rounding`);
    assert.ok(Math.abs(metres[1]! - 2e-6 * Math.SQRT2) < 1e-15);
  });

  test("falls back to integration when near-collinear rounding does not fit the budget", () => {
    // x = t and y = 1e-6 t^2: the residual estimate fits, but piece and sum rounding do not.
    const curve = pieceOf(
      0, 1, 0, 0,
      0, 0, 1e-6, 0,
      0, 0, 0, 0,
    );
    const tolerance = 2.000000031e-6;
    const { plain, observed, after, charged, live, stops } = observeWork((work) =>
      measureWay(curve, tolerance, work));
    assert.deepEqual(observed, plain);
    assert.deepEqual(after, plain);
    assert.equal(live, 0);
    assert.deepEqual(stops.map(([stopped, held]) => [stopped, held]), stops.map(() => [true, 0]));
    assert.ok(charged["operations"]! > curve.coefficients.length, `integration was not charged: ${charged["operations"]}`);
    const { metres, difference } = plain;
    assert.ok(difference <= tolerance, `the bound ${difference} m exceeds ${tolerance} m`);
    const exact = 1 + (2 / 3) * 1e-12;
    assert.ok(Math.abs(metres[1]! - exact) <= tolerance, `${metres[1]!} differs from ${exact}`);
  });

  test("falls back when tiny perpendicular slopes underflow the shortcuts", () => {
    // x = 1e-170 t and y = 1e-170 t^2: the true length is 1e-170 int_0^1 sqrt(1 + 4t^2) dt.
    const curve = pieceOf(
      0, 1e-170, 0, 0,
      0, 0, 1e-170, 0,
      0, 0, 0, 0,
    );
    const tolerance = 1e-180;
    const { metres, difference } = measureWay(curve, tolerance);
    assert.ok(difference <= tolerance, `the bound ${difference} m exceeds ${tolerance} m`);
    const exact = 1.4789428575445975e-170;
    assert.ok(Math.abs(metres[1]! - exact) <= tolerance, `${metres[1]!} differs from ${exact}`);
  });

  test("rejects a subnormal collinearity shortcut beyond the triangle bound", () => {
    const s: number = AutoMovieGeometryMath.pow(2, -537);
    const curve = pieceOf(
      0, s, s, 0,
      0, s, 0.75 * s, 0,
      0, 0, 0, 0,
    );
    const tolerance = 1e-170;
    const { metres, difference } = measureWay(curve, tolerance);
    assert.ok(difference <= tolerance, `the bound ${difference} m exceeds ${tolerance} m`);
    const upper: number = (Math.sqrt(2) + 1.25) * s;
    assert.ok(metres[1]! <= upper + tolerance, `${metres[1]!} exceeds ${upper}`);
    const lower: number = AutoMovieGeometryMath.hypot(2 * s, 1.75 * s);
    assert.ok(metres[1]! >= lower - tolerance, `${metres[1]!} is below chord ${lower}`);
  });

  test("sums a speed that is exactly a square without quadrature", () => {
    // x = 3s - s^3 and y = 3s^2 have the speed 3 + 3s^2, whose sum over a second is 4.
    const curve = pieceOf(
      0, 3, 0, -1,
      0, 0, 3, 0,
      0, 0, 0, 0,
    );
    assert.ok(Math.abs(lengthOf(curve) - 4) < 1e-12);
  });
});
