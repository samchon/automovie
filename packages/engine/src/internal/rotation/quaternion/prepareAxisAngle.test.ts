import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareAxisAngle } from "./prepareAxisAngle";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    // Two ulps of one: sin, cos and the axis division each round once.
    assert.ok(Math.abs(q[key] - expected[key]) <= 2 * Number.EPSILON, `${key}: ${q[key]}`);
};

describe("prepareAxisAngle", () => {
  test("builds the half-angle rotation about a scaled axis", () => {
    // A quarter turn about +Z: (0, 0, sin 45°, cos 45°).
    near(prepareAxisAngle({ x: 0, y: 0, z: 2 })(90), {
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
  });

  test("turns negatively for a negative angle", () => {
    near(prepareAxisAngle({ x: 3, y: 0, z: 0 })(-180), { x: -1, y: 0, z: 0, w: 0 });
  });

  test("snapshots the axis", () => {
    const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turn: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(axis);
    axis.y = 0;
    axis.x = 1;
    near(turn(180), { x: 0, y: 1, z: 0, w: 0 });
  });

  test("returns fresh identities for a zero axis", () => {
    const turn: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle({
      x: 0,
      y: 0,
      z: 0,
    });
    assert.deepEqual(turn(45), { x: 0, y: 0, z: 0, w: 1 });
    assert.notEqual(turn(45), turn(45));
  });

  test("keeps a huge axis representable", () => {
    near(prepareAxisAngle({ x: 1e300, y: 1e300, z: 0 })(180), {
      x: Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0,
      w: 0,
    });
  });
});
