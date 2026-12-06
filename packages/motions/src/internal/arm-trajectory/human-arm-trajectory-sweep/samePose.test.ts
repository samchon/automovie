import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { samePose } from "./samePose";

const POSE: IAutoMovieRigidTransform = {
  position: { x: 0.1, y: 1.2, z: -0.3 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
};

/** The pose with one field moved by a step finer than a millimetre. */
function moved(change: (pose: IAutoMovieRigidTransform) => void): IAutoMovieRigidTransform {
  const pose: IAutoMovieRigidTransform = {
    position: { ...POSE.position },
    rotation: { ...POSE.rotation },
  };
  change(pose);
  return pose;
}

describe("samePose", () => {
  test("shares a sweep between equal poses", () => {
    assert.equal(samePose(POSE, moved(() => {})), true);
  });

  for (const axis of ["x", "y", "z"] as const)
    test(`keeps poses apart that differ in position.${axis}`, () => {
      assert.equal(samePose(POSE, moved((pose) => (pose.position[axis] += 1e-15))), false);
    });

  for (const axis of ["x", "y", "z", "w"] as const)
    test(`keeps poses apart that differ in rotation.${axis}`, () => {
      assert.equal(samePose(POSE, moved((pose) => (pose.rotation[axis] += 1e-15))), false);
    });
});
