import { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
import { prepareChainFit } from "../../motion-chain/prepareChainFit";

import { prepareFitHingedClosedRoots } from "./prepareFitHingedClosedRoots";

const prepareHingedArmSwivel = AutoMovieGeometryKinematicsOperations.prepareHingedArmSwivel;
const multiply = AutoMovieGeometryQuaternion.multiply;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

function rest(z: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y: 0, z },
    rotation: IDENTITY,
    scale: { x: 1, y: 1, z: 1 },
  };
}

const SKELETON: IAutoMovieSkeleton = {
  id: "closed-roots-rig",
  bones: [
    { bone: "leftUpperLeg", parent: null, rest: rest(0), constraint: { flexion: { min: -120, max: 120 }, abduction: { min: -60, max: 60 }, twist: { min: -90, max: 90 } } },
    { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: rest(0.4), constraint: { flexion: { min: 0, max: 140 }, abduction: null, twist: null } },
    { bone: "leftFoot", parent: "leftLowerLeg", rest: rest(0.4), constraint: { flexion: { min: -50, max: 50 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};

describe("prepareFitHingedClosedRoots", (): void => {
  const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
    skeleton: SKELETON,
    pose: { skeleton: SKELETON.id, root: null, joints: [] },
    chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" },
    topology: indexSkeletonTopology(SKELETON),
    jointAxes: { leftUpperLeg: AXES, leftLowerLeg: AXES, leftFoot: AXES },
  };
  const prepared = prepareChainFit(source).prepared!;

  test("selects the unambiguous zero-overshoot immobile-twist swivel root and declines multi-immobile or gated joints", (): void => {
    const closed = prepareFitHingedClosedRoots({
      prepared,
      end: {
        basis: AXES,
        frame: undefined,
        constraint: { flexion: { min: -50, max: 50 }, abduction: { min: -30, max: 30 }, twist: null },
        restInverse: IDENTITY,
      },
    });
    const swivelGeom = prepareHingedArmSwivel({
      midOffset: prepared.lowerOffset,
      midRest: prepared.lowerRotation,
      endOffset: prepared.effectorOffset,
      hinge: AXES.flexion,
    })(prepared.upper);
    const targetGeom = swivelGeom.target({ x: 0, y: 0, z: 0.6 }, { min: 0, max: 2.4 });

    // Favor the root nearest upper.w === 1 (deviation = 180 * (1 - |upper.w|)) so one root strictly beats its 180° opposite!
    const solved = closed({
      geometry: targetGeom,
      near: undefined,
      rotation: IDENTITY,
      score: (upper) => ({
        joint: { bone: "leftUpperLeg", flexion: 0, abduction: 0, twist: 0 },
        above: multiply(multiply(prepared.upper.worldRotation, upper), prepared.lowerRotation),
        overshoot: 0,
        deviation: 180 * (1 - Math.abs(upper.w)),
      }),
      error: () => 0,
    });
    assert.ok(solved !== null);
    assert.equal(solved.shortfall, 0);

    // Two immobile axes decline to the general search.
    const twoImmobile = prepareFitHingedClosedRoots({
      prepared,
      end: {
        basis: AXES,
        frame: undefined,
        constraint: { flexion: { min: -50, max: 50 }, abduction: null, twist: null },
        restInverse: IDENTITY,
      },
    });
    assert.equal(
      twoImmobile({
        geometry: targetGeom,
        near: undefined,
        rotation: IDENTITY,
        score: () => null,
        error: () => 0,
      }),
      null,
    );
  });
});
