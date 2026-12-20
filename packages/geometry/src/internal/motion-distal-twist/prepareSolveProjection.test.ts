import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { distalTwistPrepareSolve } from "./distalTwistPrepareSolve";
import { distalTwistPrepareWithProjection } from "./distalTwistPrepareWithProjection";
import { prepareSolveProjection } from "./prepareSolveProjection";

const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const SKELETON: IAutoMovieSkeleton = {
  id: "twist-rig",
  bones: [
    {
      bone: "leftLowerArm",
      parent: null,
      rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: { min: -80, max: 80 } },
    },
    {
      bone: "leftHand",
      parent: "leftLowerArm",
      rest: { translation: { x: 0, y: 0, z: 0.25 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
      constraint: { flexion: { min: -60, max: 60 }, abduction: { min: -30, max: 30 }, twist: null },
    },
  ],
};

const ABOUT_X = prepareAxisAngle(BASIS.flexion);
const ABOUT_Z = prepareAxisAngle(BASIS.twist);

describe("prepareSolveProjection", (): void => {
  const body = {
    lower: "leftLowerArm" as const,
    effector: "leftHand" as const,
    lowerBasis: BASIS,
    lowerFrame: undefined,
    effectorRest: IDENTITY,
    effectorBasis: BASIS,
    effectorFrame: undefined,
    skeleton: SKELETON,
  };

  test("a zero-miss lower bound rules out the equally distant upper bound", (): void => {
    // A wrist held at +80 degrees requires the lower joint at -80 degrees
    // to show identity. The initial pose and the minimum are sufficient.
    const demands: number[] = [];
    const solve: ReturnType<typeof prepareSolveProjection> = prepareSolveProjection({
      ...body,
      projectEffector(local: IAutoMovieQuaternion): IAutoMovieJointPose {
        demands.push(local.z);
        return { bone: "leftHand", flexion: 0, abduction: 0, twist: 80 };
      },
    }, true);
    const result: ReturnType<typeof solve> = solve({
      joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 0 },
      effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      above: IDENTITY,
      rotation: IDENTITY,
    });
    assert.equal(result.joint.twist, -80);
    assert.equal(demands.length, 2);
    assert.ok(Math.abs(demands[0]!) < 1e-12);
    assert.ok(Math.abs(demands[1]! - Math.sin(40 * Math.PI / 180)) < 1e-12);
  });

  test("a locked lower twist needs no basin search even on a wrist miss", (): void => {
    const locked: IAutoMovieSkeleton = {
      ...SKELETON,
      bones: [
        {
          ...SKELETON.bones[0]!,
          constraint: {
            flexion: { min: 0, max: 145 }, abduction: null, twist: null,
          },
        },
        SKELETON.bones[1]!,
      ],
    };
    const solve: ReturnType<typeof prepareSolveProjection> =
      prepareSolveProjection({ ...body, skeleton: locked }, true);
    let reads: number = 0;
    for (const reference of [undefined, 45, -45]) {
      const result: ReturnType<typeof solve> = solve({
        joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 0 },
        effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
        above: IDENTITY,
        rotation: ABOUT_X(85),
        reference,
        readUntwisted(): IAutoMovieQuaternion {
          ++reads;
          return IDENTITY;
        },
      });
      assert.equal(result.joint.twist, 0);
      assert.ok(Math.abs(result.projection!.joint.flexion! - 60) <= 1e-6);
    }
    assert.equal(reads, 0);
  });

  test("absorbs axial wrist twist into the forearm within its box limits while wrist flexion takes the swing", (): void => {
    // Demand = 35° forearm twist about +Z composed with 25° wrist flexion about +X.
    // Wrist has immobile twist (null), so forearm must absorb +35° twist and wrist projects to +25° flexion!
    const target = multiply(ABOUT_Z(35), ABOUT_X(25));
    const solveSolo = distalTwistPrepareSolve(body);
    const solvePaired = distalTwistPrepareWithProjection(body);

    const request = {
      joint: { bone: "leftLowerArm" as const, flexion: 0, abduction: 0, twist: 0 },
      effector: { bone: "leftHand" as const, flexion: 0, abduction: 0, twist: 0 },
      above: IDENTITY,
      rotation: target,
    };

    const lowerJoint = solveSolo(request);
    assert.ok(Math.abs(lowerJoint.twist! - 35) <= 1e-6, `lower twist ${lowerJoint.twist}`);

    const paired = solvePaired(request);
    assert.ok(Math.abs(paired.joint.twist! - 35) <= 1e-6);
    assert.ok(Math.abs(paired.projection.joint.flexion! - 25) <= 1e-6);
    assert.equal(paired.projection.joint.twist, 0);
  });

  test("clamps unreachable twist to the nearest forearm bound and keeps reference continuity inside its basin", (): void => {
    const solve = prepareSolveProjection(body, false);
    const unconstrainedRef = solve({
      joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 10 },
      effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      above: IDENTITY,
      rotation: ABOUT_Z(110),
    });
    assert.equal(unconstrainedRef.projection, undefined);
    assert.ok(Math.abs(unconstrainedRef.joint.twist! - 80) <= 1e-6, `clamped twist ${unconstrainedRef.joint.twist}`);

    // With a reference, the continued solve stops on the TIE (1e-6 rad ~= 5.73e-5 deg) error band boundary.
    const overTwisted = solve({
      joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 10 },
      effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      above: IDENTITY,
      rotation: ABOUT_Z(110),
      reference: 75,
    });
    assert.equal(overTwisted.projection, undefined);
    assert.ok(Math.abs(overTwisted.joint.twist! - 80) <= 1e-4, `clamped twist ${overTwisted.joint.twist}`);
  });

  test("unit-normalizes the inverse of above*lower matching AutoMovieGeometryQuaternion.inverse", (): void => {
    const solvePaired = distalTwistPrepareWithProjection(body);
    const target = multiply(ABOUT_Z(35), ABOUT_X(25));
    const unitRes = solvePaired({
      joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 0 },
      effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      above: IDENTITY,
      rotation: target,
    });
    const scaledAbove = { x: 0, y: 0, z: 0, w: 2 };
    const scaledRes = solvePaired({
      joint: { bone: "leftLowerArm", flexion: 0, abduction: 0, twist: 0 },
      effector: { bone: "leftHand", flexion: 0, abduction: 0, twist: 0 },
      above: scaledAbove,
      rotation: target,
    });
    assert.ok(Math.abs(scaledRes.joint.twist! - unitRes.joint.twist!) <= 1e-12);
    assert.ok(Math.abs(scaledRes.projection.joint.flexion! - unitRes.projection.joint.flexion!) <= 1e-12);
  });
});
