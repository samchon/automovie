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

const SKELETON: IAutoMovieSkeleton = {
  id: "source-rig",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 120 }, abduction: { min: -45, max: 45 }, twist: { min: -45, max: 45 } } },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.4), constraint: { flexion: { min: 0, max: 140 }, abduction: null, twist: null } },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.4), constraint: null },
  ],
};

describe("prepareHingedChainSource", (): void => {
  test("ignores props.target at preparation and evaluates independent targets from the shared source", (): void => {
    const props: IAutoMovieFitChainToTargetProps = {
      skeleton: SKELETON,
      pose: { skeleton: SKELETON.id, root: null, joints: [] },
      chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
      topology: indexSkeletonTopology(SKELETON),
      jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
      target: { x: 999, y: 999, z: 999 },
    };
    const source = prepareHingedChainSource(props)!;
    assert.ok(source !== null);

    const near = source.at({ x: 0, y: 0, z: 0.6 })!;
    const far = source.at({ x: 0, y: 0, z: 2 })!;
    assert.equal(near.branches[0]!.shortfall, 0);
    // Max reach is 0.4 + 0.4 = 0.8 m -> target at z = 2 m has shortfall 1.2 m!
    assert.ok(Math.abs(far.branches[0]!.shortfall - 1.2) <= 1e-12);
  });
});
