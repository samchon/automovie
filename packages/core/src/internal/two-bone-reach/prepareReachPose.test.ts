import {
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const prepareResolvePose = SharedKinematics.prepareResolvePose;
import { prepareReachPose } from "./prepareReachPose";

const HUMANOID_REST_FRAMES = AutoMovieGeometryHumanoidRomOperations.HUMANOID_REST_FRAMES;
const HUMANOID_JOINT_AXES = AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
  z: number,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: { translation: { x, y, z }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
    constraint: null,
  };
}

const armSkeleton = (lowerParent: AutoMovieHumanoidBone | null = "leftUpperArm"): IAutoMovieSkeleton => ({
  id: "reach-rig",
  bones: [
    bone("hips", null, 0, 1, 0),
    bone("leftUpperArm", "hips", 0.2, 0.4, 0),
    bone("leftLowerArm", lowerParent, 0.3, 0, 0),
    bone("leftHand", "leftLowerArm", 0.25, 0, 0),
  ],
});

describe("prepareReachPose", (): void => {
  test("solves a reachable target so forward kinematics lands the hand on the target", (): void => {
    const skeleton: IAutoMovieSkeleton = armSkeleton();
    const reach = prepareReachPose(skeleton, "left");
    // Shoulder stands at (0.2, 1.4, 0) with upper=0.3 m and lower=0.25 m (max reach 0.55 m).
    const target = { x: 0.45, y: 1.35, z: 0.25 };
    const pose = reach(target);
    assert.ok(pose !== null);
    assert.equal(pose.skeleton, "reach-rig");
    assert.deepEqual(
      pose.joints.map((j): string => j.bone),
      ["leftUpperArm", "leftLowerArm"],
    );

    const resolved = prepareResolvePose(skeleton, HUMANOID_JOINT_AXES, HUMANOID_REST_FRAMES)(pose);
    const hand = resolved.find((entry): boolean => entry.bone === "leftHand")!;
    const distance: number = Math.hypot(
      hand.worldPosition.x - target.x,
      hand.worldPosition.y - target.y,
      hand.worldPosition.z - target.z,
    );
    assert.ok(distance <= 1e-4, `hand residual ${distance}`);
  });

  test("extends onto the reach shell beyond max reach and returns null for shoulder-coincident target or broken chain", (): void => {
    const skeleton: IAutoMovieSkeleton = armSkeleton();
    const reach = prepareReachPose(skeleton, "left");
    const stretched = reach({ x: 5, y: 1.4, z: 0 });
    assert.ok(stretched !== null);
    const resolved = prepareResolvePose(skeleton, HUMANOID_JOINT_AXES, HUMANOID_REST_FRAMES)(stretched);
    const hand = resolved.find((entry): boolean => entry.bone === "leftHand")!;
    // Straight arm reaches along +X from shoulder (0.2, 1.4, 0) by 0.3 + 0.25 = 0.55 m to (0.75, 1.4, 0).
    assert.ok(
      Math.hypot(hand.worldPosition.x - 0.75, hand.worldPosition.y - 1.4, hand.worldPosition.z) <= 1e-4,
      JSON.stringify(hand.worldPosition),
    );

    assert.equal(reach({ x: 0.2, y: 1.4, z: 0 }), null);

    const broken = prepareReachPose(armSkeleton("hips"), "left");
    assert.equal(broken({ x: 0.45, y: 1.35, z: 0.25 }), null);
  });
});
