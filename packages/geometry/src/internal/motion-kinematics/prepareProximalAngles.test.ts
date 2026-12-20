import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFitChainToTargetProps, IAutoMovieJointAxes, IAutoMovieSkeleton, IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;

import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { prepareProximalAngles } from "./prepareProximalAngles";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "proximal-angles",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 170 }, abduction: { min: -80, max: 80 }, twist: { min: -90, max: 90 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: null } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: null },
  ],
};
const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
  skeleton,
  pose: { skeleton: skeleton.id, root: null, joints: [] },
  chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
  topology: indexSkeletonTopology(skeleton),
  jointAxes: { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes },
};

describe("prepareProximalAngles", () => {
  const read = prepareProximalAngles(source, prepareChainFit(source).prepared!, axes, axes);

  test("decomposes each joint's own rotation on its basis", () => {
    const angles = read({
      upper: AutoMovieGeometryQuaternion.prepareAxisAngle(axes.abduction)(35),
      lower: AutoMovieGeometryQuaternion.prepareAxisAngle(axes.flexion)(70),
    });
    assert.equal(angles.upper.bone, "rightUpperArm");
    assert.equal(angles.lower.bone, "rightLowerArm");
    assert.ok(nclose(angles.upper.abduction!, 35, 1e-9) && nclose(angles.upper.flexion!, 0, 1e-9));
    assert.ok(nclose(angles.lower.flexion!, 70, 1e-9));
  });

  test("reads the rest as zero on both joints", () => {
    const identity = AutoMovieGeometryQuaternion.identity();
    const angles = read({ upper: identity, lower: identity });
    assert.ok(nclose(angles.upper.flexion!, 0, 1e-12) && nclose(angles.lower.flexion!, 0, 1e-12));
  });
});
