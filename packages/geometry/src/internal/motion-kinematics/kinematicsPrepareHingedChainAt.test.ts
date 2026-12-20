import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;

import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { kinematicsPrepareHingedChainAt } from "./kinematicsPrepareHingedChainAt";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-chain-at",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 170 }, abduction: { min: -80, max: 80 }, twist: { min: -90, max: 90 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: { min: -80, max: 80 } } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: { flexion: { min: -70, max: 70 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};
const topology = indexSkeletonTopology(skeleton);
function request(target: IAutoMovieVector3, rotate: boolean): IAutoMovieFitChainToTargetProps {
  return {
    skeleton,
    pose: { skeleton: skeleton.id, root: null, joints: [] },
    chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
    target,
    topology,
    jointAxes: { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes },
    ...(rotate ? { effectorRotation: AutoMovieGeometryQuaternion.prepareAxisAngle(axes.abduction)(25) } : {}),
  };
}
function bend(distance: number): number {
  // Law of cosines on two unit bones: the hinge's turn off straight.
  return 180 - (Math.acos((2 - distance * distance) / 2) * 180) / Math.PI;
}
function joint(joints: readonly IAutoMovieJointPose[], bone: string): IAutoMovieJointPose {
  return joints.find((entry) => entry.bone === bone)!;
}

describe("kinematicsPrepareHingedChainAt", () => {
  const source = request({ x: 0, y: 0, z: 2 }, true);
  const placer = kinematicsPrepareHingedChainAt(source, prepareChainFit(source));

  test("bends the hinge by the law of cosines at every swivel before any range", () => {
    const target = { x: 0.9, y: 0, z: 1.2 };
    for (const swivel of [-120, -30, 0, 45, 160]) {
      const free = placer.free(request(target, true), swivel, 0);
      assert.ok(free !== null);
      assert.ok(nclose(Math.abs(free.lower.flexion!), bend(1.5), 1e-9));
      assert.equal(free.lower.bone, "rightLowerArm");
    }
  });

  test("reads the end joint and its charts only for a requested rotation", () => {
    const target = { x: 0.3, y: 0, z: 1.5 };
    const rotated = placer.free(request(target, true), 0, 0);
    assert.ok(rotated !== null && rotated.effector !== null && rotated.charts.effector !== null);
    const plain = request({ x: 0, y: 0, z: 2 }, false);
    const bare = kinematicsPrepareHingedChainAt(plain, prepareChainFit(plain)).free(request(target, false), 0, 0);
    assert.ok(bare !== null && bare.effector === null && bare.charts.effector === null);
    assert.equal(bare.charts.upper.length, 2);
  });

  test("places a reachable target with no shortfall and an unreachable one by its excess length", () => {
    const reach = placer.place(request({ x: 0.9, y: 0, z: 1.2 }, true), 0, 0);
    assert.ok(reach !== null);
    assert.equal(reach.shortfall, 0);
    const lower = joint(reach.pose.joints, "rightLowerArm");
    assert.ok(reach.clamped || nclose(Math.abs(lower.flexion!), bend(1.5), 1e-9));
    const far = placer.place(request({ x: 0, y: 0, z: 2.5 }, true), 30, 0);
    assert.ok(far !== null && nclose(far.shortfall, 0.5, 1e-9));
  });
});
