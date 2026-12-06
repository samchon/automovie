import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClampPose } from "./prepareClampPose";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const rest = { translation: { x: 0, y: -0.4, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
const SKELETON: IAutoMovieSkeleton = {
  id: "rig",
  bones: [
    {
      bone: "leftLowerLeg",
      parent: null,
      rest,
      constraint: { flexion: { min: -150, max: 0 }, abduction: { min: 0, max: 0 }, twist: { min: 0, max: 0 } },
    },
  ],
};

describe("prepareClampPose", (): void => {
  const clamp = prepareClampPose(SKELETON);

  test("projects each joint into its range and keeps the pose's root", (): void => {
    const root = { translation: { x: 1, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } };
    const pose = clamp({ skeleton: "rig", root, joints: [{ bone: "leftLowerLeg", flexion: 20, abduction: 5, twist: null }] });
    assert.equal(pose.root, root);
    assert.equal(pose.skeleton, "rig");
    assert.equal(pose.joints[0]!.flexion, 0);
    assert.ok(pose.joints[0]!.abduction === 0 || pose.joints[0]!.abduction === null);
  });

  test("keeps a joint already inside its range", (): void => {
    const joint = { bone: "leftLowerLeg" as const, flexion: -90, abduction: null, twist: null };
    assert.deepEqual(clamp({ skeleton: "rig", root: null, joints: [joint] }).joints[0], joint);
  });

  test("carries its joint clamp and angle form as members", (): void => {
    assert.equal(clamp.joints({ bone: "leftLowerLeg", flexion: -200, abduction: null, twist: null }).flexion, -150);
    assert.equal(clamp.values("leftLowerLeg", -200, null, null).flexion, -150);
  });
});
