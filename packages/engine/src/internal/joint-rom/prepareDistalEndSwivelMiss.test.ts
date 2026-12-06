import type { IAutoMovieJointAxes, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDistalEndSwivelMiss } from "./prepareDistalEndSwivelMiss";

// A right-handed basis whose twist is +z.
const BASIS: IAutoMovieJointAxes = { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 0, y: 0, z: 1 } };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const R: number = Math.PI / 180;

// The distal end circles +z at 60 degrees: (sin 60 cos s, sin 60 sin s, cos 60).
function circle(swivel: number): IAutoMovieVector3 {
  return { x: Math.sin(60 * R) * Math.cos(swivel * R), y: Math.sin(60 * R) * Math.sin(swivel * R), z: Math.cos(60 * R) };
}

describe("prepareDistalEndSwivelMiss", () => {
  const miss = prepareDistalEndSwivelMiss({ basis: BASIS, constraint: { flexion: { min: -30, max: 30 }, abduction: null, twist: null }, axis: Z })(circle)!;

  test("measures no miss over an interval inside the box", () => {
    assert.equal(miss(-1, 1), 0);
  });

  test("lowers the midpoint's miss by the interval's reach and the tolerance", () => {
    // At 90 degrees the end lies on the 60-degree meridian, 30 past the range;
    // the readings' radius is sin 60 and the interval's half width 1.
    const expected: number = 30 - Math.sin(60 * R) - 0.01;
    assert.ok(Math.abs(miss(89, 91) - expected) <= 1e-9, `received ${miss(89, 91)}, expected ${expected}`);
  });

  test("bounds a wide interval's miss at zero", () => {
    assert.equal(miss(0, 180), 0);
  });

  test("has no miss for a joint without a reader", () => {
    assert.equal(prepareDistalEndSwivelMiss({ basis: BASIS, constraint: null, axis: Z })(circle), null);
  });
});
