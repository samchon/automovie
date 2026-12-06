import type { IAutoMovieJointConstraint, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { swingTwistBasisOf } from "../swing-twist/swingTwistBasisOf";
import { prepareReached } from "./prepareReached";

const BOX: IAutoMovieJointConstraint = {
  flexion: { min: -60, max: 60 },
  abduction: { min: -30, max: 30 },
  twist: null,
};
// Flexion turns about +x, abduction about +z, and the rest direction is +y; (x × y) · z = 1.
const BASIS = swingTwistBasisOf(DEFAULT_JOINT_AXES);
const FLEXED: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle(BASIS.f);
const ABDUCTED: (degrees: number) => IAutoMovieQuaternion = prepareAxisAngle(BASIS.a);

// The rest direction flexed, then abducted about the fixed abduction axis.
function direction(flexion: number, abduction: number): IAutoMovieVector3 {
  return rotateVector(ABDUCTED(abduction), rotateVector(FLEXED(flexion), BASIS.u));
}

describe("prepareReached", () => {
  const reached = prepareReached(BOX, undefined, BASIS, 1, FLEXED, true);

  test("reaches a direction whose flexion and abduction are inside the box", () => {
    assert.equal(reached(BASIS.u), true);
    assert.equal(reached(direction(45, 0)), true);
    assert.equal(reached(direction(0, 20)), true);
    assert.equal(reached(direction(45, 20)), true);
    assert.equal(reached(direction(-45, -20)), true);
  });

  test("refuses a direction past either interval", () => {
    assert.equal(reached(direction(70, 0)), false);
    assert.equal(reached(direction(0, 40)), false);
    assert.equal(reached(direction(45, 40)), false);
  });

  test("applies the swing cone unless the region is cone free", () => {
    // 2 acos(cos 22.5 cos 10) = 49.0 degrees of swing.
    const cone: IAutoMovieJointConstraint = { ...BOX, swingDeg: 40 };
    assert.equal(prepareReached(cone, undefined, BASIS, 1, FLEXED, false)(direction(45, 20)), false);
    assert.equal(prepareReached(cone, undefined, BASIS, 1, FLEXED, false)(direction(20, 10)), true);
    assert.equal(prepareReached(cone, undefined, BASIS, 1, FLEXED, true)(direction(45, 20)), true);
  });

  test("reaches the abduction axis only through a flexion that points along it", () => {
    assert.equal(reached(BASIS.a), false);
    assert.equal(prepareReached({ ...BOX, flexion: { min: -100, max: 100 } }, undefined, BASIS, 1, FLEXED, true)(BASIS.a), true);
  });
});
