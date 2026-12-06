import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { inverseRotationVectorJacobian } from "./inverseRotationVectorJacobian";

const near = (v: IAutoMovieVector3 | null, expected: IAutoMovieVector3, tolerance: number): void => {
  assert.ok(v !== null);
  for (const key of ["x", "y", "z"] as const)
    assert.ok(Math.abs(v[key] - expected[key]) <= tolerance, `${key}: ${v[key]}`);
};

describe("inverseRotationVectorJacobian", () => {
  // dr = omega + r x omega / 2 + (1 - (t/2) cot(t/2)) / t^2 r x (r x omega).

  test("copies the rate at the zero rotation", () => {
    const rate = { x: 1, y: 2, z: 3 };
    const derivative = inverseRotationVectorJacobian({ x: 0, y: 0, z: 0 }, rate);
    assert.deepEqual(derivative, rate);
    assert.notEqual(derivative, rate);
  });

  test("copies a rate along the axis below a full turn", () => {
    assert.deepEqual(inverseRotationVectorJacobian({ x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: -1 }), {
      x: 0,
      y: 0,
      z: -1,
    });
  });

  test("copies an exactly commuting rate at or beyond a full turn", () => {
    assert.deepEqual(inverseRotationVectorJacobian({ x: 0, y: 0, z: 7 }, { x: 0, y: 0, z: 2 }), {
      x: 0,
      y: 0,
      z: 2,
    });
  });

  test("refuses a rate that only rounds parallel at or beyond a full turn", () => {
    // 8 (1 + 2^-52)(1 - 2^-53) rounds to 8, but the exact cross product is nonzero.
    assert.equal(
      inverseRotationVectorJacobian({ x: 0, y: 8 * (1 + 2 ** -52), z: 8 }, { x: 0, y: 1, z: 1 - 2 ** -53 }),
      null,
    );
  });

  test("refuses a perpendicular rate at or beyond a full turn", () => {
    assert.equal(inverseRotationVectorJacobian({ x: 0, y: 0, z: 2 * Math.PI }, { x: 1, y: 0, z: 0 }), null);
  });

  test("maps a perpendicular rate at a quarter turn", () => {
    // t = pi/2: c t^2 = 1 - pi/4, so dr = (1 - (1 - pi/4), pi/4, 0).
    near(
      inverseRotationVectorJacobian({ x: 0, y: 0, z: Math.PI / 2 }, { x: 1, y: 0, z: 0 }),
      { x: Math.PI / 4, y: Math.PI / 4, z: 0 },
      1e-15,
    );
  });

  test("maps a perpendicular rate beyond a half turn", () => {
    // t = 3 pi/2: cot(3 pi/4) = -1, so c t^2 = 1 + 3 pi/4 and dr = (-3 pi/4, 3 pi/4, 0).
    near(
      inverseRotationVectorJacobian({ x: 0, y: 0, z: (3 * Math.PI) / 2 }, { x: 1, y: 0, z: 0 }),
      { x: (-3 * Math.PI) / 4, y: (3 * Math.PI) / 4, z: 0 },
      2e-15,
    );
  });
});
