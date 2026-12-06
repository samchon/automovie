import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareSplitSwingTwist } from "./prepareSplitSwingTwist";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 1e-15, `${key}: ${q[key]}`);
};

describe("prepareSplitSwingTwist", () => {
  const split = prepareSplitSwingTwist({ x: 0, y: 0, z: 5 });

  test("splits a rotation about the axis into pure twist", () => {
    const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const result = split(quarterZ);
    near(result.twist, quarterZ);
    near(result.swing, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("splits a mixed rotation into a perpendicular swing after the twist", () => {
    // (1/2, 1/2, 1/2, 1/2) twists a quarter turn about +Z; the rest,
    // q * conj(twist) = (0, sqrt 1/2, 0, sqrt 1/2), swings about +Y.
    const result = split({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    near(result.twist, { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    near(result.swing, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
  });

  test("returns a copied swing and no twist for a perpendicular half turn", () => {
    const halfX = { x: 1, y: 0, z: 0, w: 0 };
    const result = split(halfX);
    assert.deepEqual(result, { swing: halfX, twist: { x: 0, y: 0, z: 0, w: 1 } });
    assert.notEqual(result.swing, halfX);
  });
});
