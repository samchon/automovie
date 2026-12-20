import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { distalTwistPrepare } from "../motion-distal-twist/distalTwistPrepare";

import { prepareDistalTwistRange } from "./prepareDistalTwistRange";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const BASIS: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
const UPPER_RESOLVED: IAutoMovieResolvedBone = {
  bone: "leftUpperArm",
  localRotation: IDENTITY,
  worldPosition: { x: 0, y: 0, z: 0 },
  worldRotation: IDENTITY,
};
const FIXED = distalTwistPrepare({
  effectorRest: IDENTITY,
  effectorBasis: BASIS,
  effectorFrame: undefined,
});
const ABOUT_Z = prepareAxisAngle(BASIS.twist);

function buildReader(constraint: IAutoMovieJointConstraint | null) {
  return prepareDistalTwistRange({
    prepared: {
      upper: UPPER_RESOLVED,
      lowerRotation: IDENTITY,
      lowerDomain: { bone: "leftLowerArm", constraint },
    },
    axis: BASIS.twist,
    frame: undefined,
    flexion: BASIS.flexion,
    fixed: FIXED,
  });
}

describe("prepareDistalTwistRange", (): void => {
  test("admits swivels whose induced forearm twist stays within the box twist limits and refuses outside", (): void => {
    const read = buildReader({
      flexion: { min: 0, max: 145 },
      abduction: null,
      twist: { min: -40, max: 40 },
    });
    // Upper arm turns by swivel about +Z while elbow hinge stays straight (identity) and
    // requested wrist rotation stays at identity -> required forearm twist is -swivel.
    const range = read({
      posed: (swivel: number) => ({ upper: ABOUT_Z(swivel), lower: IDENTITY }),
      rotation: IDENTITY,
    });
    assert.ok(range !== null);
    assert.equal(range.admits(0), true);
    assert.equal(range.admits(30), true);
    assert.equal(range.admits(-30), true);
    assert.equal(range.admits(90), false);
    assert.equal(range.admits(180), false);
    assert.ok(range.breaks.length >= 2);
  });

  test("returns null when the mid joint lacks a constraint, has immobile twist, or carries a swing-twist gate", (): void => {
    const request = {
      posed: () => ({ upper: IDENTITY, lower: IDENTITY }),
      rotation: IDENTITY,
    };
    assert.equal(buildReader(null)(request), null);
    assert.equal(
      buildReader({ flexion: { min: 0, max: 145 }, abduction: null, twist: null })(request),
      null,
    );
    assert.equal(
      buildReader({
        flexion: { min: -90, max: 90 },
        abduction: { min: -90, max: 90 },
        twist: { min: -30, max: 30 },
        swingTwist: { twist: { min: -30, max: 30 }, reach: 60 },
      })(request),
      null,
    );
  });
});
