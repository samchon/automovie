import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { prepareHingedChainRig } from "./prepareHingedChainRig";
import { prepareHingedChainSource } from "./prepareHingedChainSource";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function makeSkeleton(lowerAbduction: { min: number; max: number } | null): IAutoMovieSkeleton {
  return {
    id: "hinged-rig",
    bones: [
      { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 170 }, abduction: { min: -80, max: 80 }, twist: { min: -90, max: 90 } } },
      { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(0.3), constraint: { flexion: { min: 0, max: 145 }, abduction: lowerAbduction, twist: { min: -80, max: 80 } } },
      { bone: "rightHand", parent: "rightLowerArm", rest: rest(0.25), constraint: null },
    ],
  };
}

describe("prepareHingedChainRig and prepareHingedChainSource", (): void => {
  test("prepares reusable rig and source stages for a hinged mid joint and resolves bend branches per target", (): void => {
    const skeleton = makeSkeleton(null);
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton,
      pose: { skeleton: skeleton.id, root: null, joints: [] },
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      topology: indexSkeletonTopology(skeleton),
      jointAxes: { rightUpperArm: AXES, rightLowerArm: AXES, rightHand: AXES },
      target: { x: 0, y: 0, z: 0.4 },
    };
    const workspace = prepareChainFit(props);
    const rigUnoriented = prepareHingedChainRig(props, workspace.prepared!, workspace.rig, false);
    const rigOriented = prepareHingedChainRig(props, workspace.prepared!, workspace.rig, true);
    assert.ok(rigUnoriented !== null && rigUnoriented.effector === null);
    assert.ok(rigOriented !== null && rigOriented.effector !== null);

    const source = prepareHingedChainSource(props, workspace, rigUnoriented);
    assert.ok(source !== null);
    const atReachable = source.at({ x: 0, y: -0.1, z: 0.4 });
    assert.ok(atReachable !== null);
    assert.ok(atReachable.branches.length >= 1);
    assert.equal(atReachable.branches[0]!.shortfall, 0);
  });

  test("returns null when the mid joint permits abduction (not a hinge)", (): void => {
    const ballMid = makeSkeleton({ min: -20, max: 20 });
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton: ballMid,
      pose: { skeleton: ballMid.id, root: null, joints: [] },
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      topology: indexSkeletonTopology(ballMid),
      jointAxes: { rightUpperArm: AXES, rightLowerArm: AXES, rightHand: AXES },
      target: { x: 0, y: 0, z: 0.4 },
    };
    const workspace = prepareChainFit(props);
    assert.equal(prepareHingedChainRig(props, workspace.prepared!, workspace.rig, false), null);
    assert.equal(prepareHingedChainSource(props, workspace), null);
  });
});
