import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieJointConstraint, IAutoMovieSkeleton } from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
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

  test("leaves a joint free whose bone states no range, whatever its name", () => {
    const clamp = prepareClampJointToSkeleton({
      id: "rig", bones: [bone("hips", null, null), bone("leftLowerLeg", "hips", null)],
    });
    const bent = { bone: "leftLowerLeg", flexion: 200, abduction: null, twist: null } as const;
    assert.equal(clamp(bent), bent);
    assert.equal(clamp.values("leftLowerLeg", 200, null, null).flexion, 200);
  });

  test("reads a range of swing and twist by the default basis where the bone states no axes", () => {
    const range: IAutoMovieJointConstraint = {
      flexion: { min: -30, max: 30 }, abduction: { min: -30, max: 30 }, twist: { min: -90, max: 90 },
      swingTwist: { twist: { min: -15, max: 15 } },
    };
    const spine: IAutoMovieBone = bone("spine", null, range);
    const turned = { bone: "spine", flexion: 20, abduction: 10, twist: 50 } as const;
    const bare = prepareClampJointToSkeleton({ id: "rig", bones: [spine] })(turned);
    assert.deepEqual(bare, prepareClampJointToSkeleton({ id: "rig", bones: [{ ...spine, axes: DEFAULT_JOINT_AXES }] })(turned));
    assert.notDeepEqual(bare, turned);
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
