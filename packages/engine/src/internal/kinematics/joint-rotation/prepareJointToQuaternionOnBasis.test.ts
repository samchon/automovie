import type { IAutoMovieJointAxes, IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJointToQuaternionOnBasis } from "./prepareJointToQuaternionOnBasis";

const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function near(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-15, `${key}: ${actual[key]} vs ${expected[key]}`);
}

describe("prepareJointToQuaternionOnBasis", () => {
  test("turns 100 degrees of clinical flexion on a neutral-10, sign -1 frame into -90 about the flexion axis", () => {
    const compose = prepareJointToQuaternionOnBasis(BASIS, { flexion: { sign: -1, neutral: 10 } });
    // rig = (100 - 10) / -1 = -90: (sin(-45), 0, 0, cos(-45)).
    near(compose({ flexion: 100, abduction: null, twist: null }), { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
  });

  test("reads null angles as rest and gives the identity", () => {
    near(prepareJointToQuaternionOnBasis(BASIS)({ flexion: null, abduction: null, twist: null }), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("does not depend on the axes' lengths", () => {
    const scaled = prepareJointToQuaternionOnBasis({
      flexion: { x: 3, y: 0, z: 0 },
      abduction: { x: 0, y: 0.5, z: 0 },
      twist: { x: 0, y: 0, z: 7 },
    });
    // A twist of 60 about +z: (0, 0, sin 30, cos 30).
    near(scaled({ flexion: 0, abduction: 0, twist: 60 }), { x: 0, y: 0, z: 0.5, w: Math.sqrt(3) / 2 });
  });

  test("applies a distal twist inside flexion on scaled axes", () => {
    const compose = prepareJointToQuaternionOnBasis({
      flexion: { x: 2, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 4 },
      twistPlacement: "distal",
    });
    // Rx(90) Rz(90) = (s, 0, 0, s)(0, 0, s, s) = (1/2, -1/2, 1/2, 1/2).
    near(compose({ flexion: 90, abduction: null, twist: 90 }), { x: 0.5, y: -0.5, z: 0.5, w: 0.5 });
  });

  test("returns a fresh quaternion for every call", () => {
    const compose = prepareJointToQuaternionOnBasis(BASIS);
    const joint = { flexion: 10, abduction: 20, twist: 30 };
    assert.notEqual(compose(joint), compose(joint));
  });
});
