import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieTransform,
} from "@automovie/interface";
import { prepareBlendHumanJoint } from "./prepareBlendHumanJoint";

/** Integer hinge endpoints and dyadic progress produce exact readings here. */
const HINGE_TOLERANCE: number = 0;

/**
 * The quaternion half-arc is 10 degrees. Its acos and sine-divisor factors are
 * each below six. Allow 128 ulps for the remaining products, normalizations and
 * angle extraction, then convert the resulting radian bound to degrees.
 */
const ARC_TOLERANCE: number = 128 * 6 * 6 * Number.EPSILON * (180 / Math.PI);

/**
 * Selected joints resolve their metadata before sampling, and the angular
 * branch still follows the first constraint and the last explicit axes.
 *
 * Scenarios:
 *
 * 1. A full joint at +170 and -170 degrees crosses the short 20-degree arc. A
 *    later hinge constraint and an earlier degenerate basis do not win. The
 *    same shares return the same angles in reverse or repeated order.
 * 2. A selected hinge with a null override uses its canonical hinge constraint
 *    without reading axes. An absent, unselected eye retains canonical
 *    fallback.
 * 3. Clipping preserves valid endpoint identity. A degenerate ball basis refuses
 *    preparation of the selected joint.
 * 4. A bounded twist crosses through zero inside its interval when the shorter
 *    rotation would cross the missing arc around 180 degrees.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines rig metadata resolution, short legal rotation, clipping identity and invalid basis admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a blend with conflicting metadata, reads hinges and fallback joints, and samples a degenerate selected basis at clipped and interior shares.
 * @evidence contracts/development/testing.md#independent-expectations The +170° to −170° pose has a 20° short arc unless the interval excludes it. Exact endpoint identity survives a refused interior and prepared axes are not reread.
 */
describe("prepareBlendHumanJoint", () => {
  test("blends a joint along its rotation's half-arc within the measured bound", () => {
    const rest: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
      rotationOrder: "flexion-abduction-twist",
    };
    const degenerate: IAutoMovieJointAxes = {
      ...axes,
      flexion: { x: 0, y: 0, z: 0 },
    };
    const ball: IAutoMovieJointConstraint = {
      flexion: { min: -180, max: 180 },
      abduction: { min: -45, max: 45 },
      twist: { min: -45, max: 45 },
    };
    const hinge: IAutoMovieJointConstraint = {
      flexion: { min: -180, max: 180 },
      abduction: null,
      twist: null,
    };
    const first: IAutoMovieBone = {
      bone: "head",
      parent: null,
      rest,
      constraint: ball,
      axes: degenerate,
    };
    let reads: number = 0;
    const next: IAutoMovieBone = {
      bone: "head",
      parent: null,
      rest,
      constraint: hinge,
      get axes(): IAutoMovieJointAxes {
        ++reads;
        return axes;
      },
    };
    const omittedAxes: IAutoMovieBone = {
      bone: "head",
      parent: null,
      rest,
      constraint: hinge,
    };
    const elbow: IAutoMovieBone = {
      bone: "leftLowerArm",
      parent: "head",
      rest,
      constraint: null,
      get axes(): IAutoMovieJointAxes {
        throw new Error("A hinge has no rotational frame to read");
      },
    };
    const neck: IAutoMovieBone = {
      bone: "neck",
      parent: "head",
      rest,
      constraint: null,
      axes: degenerate,
    };
    const spine: IAutoMovieBone = {
      bone: "spine",
      parent: "head",
      rest,
      constraint: {
        flexion: { min: -45, max: 45 },
        abduction: { min: -45, max: 45 },
        twist: { min: -180, max: 180 },
        swingTwist: { twist: { min: -175, max: 175 }, reach: 90 },
      },
      axes,
    };
    const bones: (IAutoMovieBone | undefined)[] = [];
    for (const row of [first, elbow, neck, spine])
      bones[AutoMovieEngineBoneIndex[row.bone]] = row;
    const body: Parameters<typeof prepareBlendHumanJoint>[0] = {
      skeleton: {
        id: "selected-joints",
        bones: [first, next, omittedAxes, elbow, neck, spine],
      },
      bones,
    };
    const sample: ReturnType<typeof prepareBlendHumanJoint> =
      prepareBlendHumanJoint(body);
    const head = sample("head");
    const preparedReads: number = reads;
    assert.ok(preparedReads > 0, "selected axes are read in preparation");

    const from: readonly [number, number, number] = [170, 0, 0];
    const to: readonly [number, number, number] = [-170, 0, 0];
    const turn = head(from, to);
    const quarter = turn(0.25);
    const threeQuarters = turn(0.75);
    const repeated = turn(0.25);
    assert.ok((() =>
        nclose(quarter[0], 175, ARC_TOLERANCE) &&
        nclose(threeQuarters[0], -175, ARC_TOLERANCE) &&
        nclose(repeated[0], 175, ARC_TOLERANCE) &&
        nclose(repeated[1], 0, ARC_TOLERANCE) &&
        nclose(repeated[2], 0, ARC_TOLERANCE))(), "the first constraint and last explicit axes produce the short arc");
    assert.deepStrictEqual(reads, preparedReads, "sampling does not revisit the selected axis records");

    const bend: readonly [number, number, number] = sample("leftLowerArm")(
      [0, 0, 0],
      [20, 0, 20],
    )(0.25);
    const gaze: readonly [number, number, number] = sample("leftEye")(
      [0, 0, -20],
      [20, 0, 20],
    )(0.25);
    assert.ok((() =>
        nclose(bend[0], 5, HINGE_TOLERANCE) &&
        nclose(bend[1], 0, HINGE_TOLERANCE) &&
        nclose(bend[2], 5, HINGE_TOLERANCE) &&
        nclose(gaze[0], 5, HINGE_TOLERANCE) &&
        nclose(gaze[1], 0, HINGE_TOLERANCE) &&
        nclose(gaze[2], -10, HINGE_TOLERANCE))(), "hinge and absent-eye fallback interpolate their legal axes");

    const neutral: readonly [number, number, number] = [0, 0, 0];
    const looking: readonly [number, number, number] = [20, 0, 0];
    assert.ok((() =>
        head(neutral, looking)(-0.25) === neutral &&
        head(neutral, looking)(1.25) === looking)(), "clipped shares preserve the supplied valid endpoints");
    assert.ok(throwsError(
        () => sample("neck"),
        "jointToQuaternion axes.flexion must have non-zero length",
      ), "a degenerate selected frame refuses during preparation");

    const bounded: readonly [number, number, number] = sample("spine")(
      [0, 0, 170],
      [0, 0, -170],
    )(0.5);
    assert.ok((() =>
        nclose(bounded[0], 0, ARC_TOLERANCE) &&
        nclose(bounded[1], 0, ARC_TOLERANCE) &&
        nclose(bounded[2], 0, ARC_TOLERANCE))(), "bounded twist blends inside its interval");
  });
});
