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
const prepareResolvePose = SharedKinematics.prepareResolvePose;
import { prepareFitHingedChainBend } from "./prepareFitHingedChainBend";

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

const SKELETON: IAutoMovieSkeleton = {
  id: "bend-rig",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: { flexion: { min: -120, max: 120 }, abduction: { min: -60, max: 60 }, twist: { min: -60, max: 60 } } },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.4), constraint: { flexion: { min: 0, max: 140 }, abduction: null, twist: null } },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.4), constraint: null },
  ],
};

describe("prepareFitHingedChainBend", (): void => {
  test("admits a legal hinged chain fit whose clamped FK lands the effector on the target", (): void => {
    const target = { x: 0.1, y: -0.2, z: 0.55 };
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton: SKELETON,
      pose: { skeleton: SKELETON.id, root: null, joints: [] },
      chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
      topology: indexSkeletonTopology(SKELETON),
      jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
      target,
    };
    const workspace = prepareChainFit(props);
    const fitBend = prepareFitHingedChainBend(workspace);
    const result = fitBend(props);
    assert.ok(result !== null && result.fitted !== null);

    const resolved = prepareResolvePose(SKELETON, props.jointAxes)(result.fitted.pose);
    const foot = resolved.find((entry) => entry.bone === "leftFoot")!;
    const dist = Math.hypot(
      foot.worldPosition.x - target.x,
      foot.worldPosition.y - target.y,
      foot.worldPosition.z - target.z,
    );
    assert.ok(dist <= 1e-4, `foot residual ${dist}`);
  });
});
