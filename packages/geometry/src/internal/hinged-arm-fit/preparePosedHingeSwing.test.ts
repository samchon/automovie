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
import { preparePosedHingeSwing } from "./preparePosedHingeSwing";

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
  id: "swing-rig",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: null },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.4), constraint: { flexion: { min: 0, max: 140 }, abduction: null, twist: null } },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.4), constraint: null },
  ],
};

describe("preparePosedHingeSwing", (): void => {
  const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
    skeleton: SKELETON,
    pose: { skeleton: SKELETON.id, root: null, joints: [] },
    chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
    topology: indexSkeletonTopology(SKELETON),
    jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
  };
  const prepared = prepareChainFit(source).prepared!;
  const swingOf = preparePosedHingeSwing(source, prepared, AXES);

  test("measures the 1-degree flexion displacement of the effector in model metres", (): void => {
    // At rest (flexion = 0), +1° rotation about +X carries effectorOffset (0, 0, 0.4) to
    // (0, -0.4 sin 1°, 0.4 cos 1°), so displacement is (0, -0.4 sin 1°, 0.4 (cos 1° - 1)).
    const delta = swingOf({ skeleton: SKELETON.id, root: null, joints: [] });
    const deg1 = Math.PI / 180;
    assert.ok(Math.abs(delta.x) <= 1e-15);
    assert.ok(Math.abs(delta.y + 0.4 * Math.sin(deg1)) <= 1e-12);
    assert.ok(Math.abs(delta.z - 0.4 * (Math.cos(deg1) - 1)) <= 1e-12);
  });
});
