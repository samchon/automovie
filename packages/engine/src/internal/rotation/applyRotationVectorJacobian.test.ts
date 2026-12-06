import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { applyRotationVectorJacobian } from "./applyRotationVectorJacobian";

const near = (v: IAutoMovieVector3 | null, expected: IAutoMovieVector3, tolerance: number): void => {
  assert.ok(v !== null);
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(v[key] - expected[key]) <= tolerance, `${key}: ${v[key]}`);
};

describe("applyRotationVectorJacobian", () => {
  // omega = d - (1 - cos t) / t^2 r x d + (t - sin t) / t^3 r x (r x d).

  test("copies the derivative at the zero rotation", () => {
    const derivative = { x: 1, y: 2, z: 3 };
    const omega = applyRotationVectorJacobian({ x: 0, y: 0, z: 0 }, derivative);
    assert.deepEqual(omega, derivative);
    assert.notEqual(omega, derivative);
  });

  test("copies a derivative along the rotation axis", () => {
    assert.deepEqual(applyRotationVectorJacobian({ x: 0, y: 3, z: 0 }, { x: 0, y: -2, z: 0 }), {
      x: 0,
      y: -2,
      z: 0,
    });
  });

  test("maps a perpendicular derivative at a quarter turn", () => {
    // t = pi/2, r x d = (0, t, 0), r x (r x d) = (-t^2, 0, 0): omega = (2/pi, -2/pi, 0).
    near(
      applyRotationVectorJacobian({ x: 0, y: 0, z: Math.PI / 2 }, { x: 1, y: 0, z: 0 }),
      { x: 2 / Math.PI, y: -2 / Math.PI, z: 0 },
      1e-15,
    );
  });

  test("maps a perpendicular derivative beyond a half turn", () => {
    // t = 3 pi/2: sin t = -1 and cos t = 0, so omega = (-1/t, -1/t, 0).
    const t: number = (3 * Math.PI) / 2;
    near(applyRotationVectorJacobian({ x: 0, y: 0, z: t }, { x: 1, y: 0, z: 0 }), { x: -1 / t, y: -1 / t, z: 0 }, 1e-15);
  });

  test("keeps the small-angle coefficients accurate", () => {
    // t = 1e-4 about +X with d = +Y: r x d = (0, 0, t), r x (r x d) = (0, -t^2, 0).
    // The closed form (1 - cos t) / t^2 would lose about half the digits here.
    const t: number = 1e-4;
    const p: number = -(0.5 - (t * t) / 24 + t ** 4 / 720);
    const b: number = 1 / 6 - (t * t) / 120 + t ** 4 / 5040;
    const omega = applyRotationVectorJacobian({ x: t, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    assert.ok(omega !== null);
    assert.equal(omega.x, 0);
    assert.ok(Math.abs(omega.y - (1 - b * t * t)) <= 2e-16, `${omega.y}`);
    assert.ok(Math.abs(omega.z / (p * t) - 1) <= 1e-15, `${omega.z}`);
  });
});
