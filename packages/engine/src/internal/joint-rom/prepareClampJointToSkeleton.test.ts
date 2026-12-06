import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieJointConstraint, IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { borrowClampJoint } from "./borrowClampJoint";
import { prepareClampJointToSkeleton } from "./prepareClampJointToSkeleton";

const REST = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const ELBOW: IAutoMovieJointConstraint = { flexion: { min: 0, max: 10 }, abduction: null, twist: null };

function bone(name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, constraint: IAutoMovieJointConstraint | null): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint };
}

const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [bone("hips", null, null), bone("leftLowerArm", "hips", ELBOW), bone("leftLowerArm", "hips", null)],
};

describe("prepareClampJointToSkeleton", () => {
  test("clamps a joint by its bone's first declared constraint", () => {
    const clamp = prepareClampJointToSkeleton(SKELETON, {});
    assert.deepEqual(clamp({ bone: "leftLowerArm", flexion: 150, abduction: 3, twist: null }), {
      bone: "leftLowerArm",
      flexion: 10,
      abduction: 0,
      twist: null,
    });
    assert.deepEqual(clamp.values("leftLowerArm", -5, null, null), { bone: "leftLowerArm", flexion: 0, abduction: null, twist: null });
  });

  test("declares itself as an owned clamp", () => {
    const clamp = prepareClampJointToSkeleton(SKELETON, {});
    assert.equal(borrowClampJoint(clamp), clamp);
  });

  test("refuses a swing-twist bone with degenerate axes only when it is used", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "rig",
      bones: [bone("hips", null, null), bone("leftUpperArm", "hips", { ...ELBOW, swingTwist: { twist: { min: -10, max: 10 } } })],
    };
    const clamp = prepareClampJointToSkeleton(skeleton, {
      leftUpperArm: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 1, y: 0, z: 0 }, twist: { x: 0, y: 0, z: 0 } },
    });
    assert.throws(() => clamp({ bone: "leftUpperArm", flexion: 0, abduction: null, twist: null }), /swingTwistRange axes/);
    assert.deepEqual(clamp({ bone: "leftLowerArm", flexion: 0, abduction: null, twist: null }).bone, "leftLowerArm");
  });
});
