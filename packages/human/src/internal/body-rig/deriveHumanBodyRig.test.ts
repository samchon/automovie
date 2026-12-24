import { AutoMovieGeometryKinematicsOperations, AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { HUMAN_TWIST_SEGMENTS } from "./HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "./IHumanTwistSegment";
import { deriveHumanBodyRig } from "./deriveHumanBodyRig";

type Side = "left" | "right";

const SIDES: readonly Side[] = ["left", "right"];

/** The rest bones of the tube figure, its rest offsets scaled. */
function restBonesOf(scale: number): IAutoMovieResolvedBone[] {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
  );
  for (const bone of rig.skeleton.bones)
    for (const axis of ["x", "y", "z"] as const)
      bone.rest.translation[axis] *= scale;
  return AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  )({ skeleton: rig.skeleton.id, root: null, joints: [] });
}

function boneOf(
  bones: readonly IAutoMovieResolvedBone[],
  name: string,
): IAutoMovieResolvedBone {
  return bones.find((bone: IAutoMovieResolvedBone): boolean => bone.bone === name)!;
}

function vector({ x, y, z }: IAutoMovieVector3): Vector3 {
  return new Vector3(x, y, z);
}

function quaternion({ x, y, z, w }: IAutoMovieQuaternion): Quaternion {
  return new Quaternion(x, y, z, w);
}

/** The unit span of a segment in the figure's axes. */
function spanOf(
  bones: readonly IAutoMovieResolvedBone[],
  start: string,
  tip: string,
): Vector3 {
  return vector(boneOf(bones, tip).worldPosition)
    .sub(vector(boneOf(bones, start).worldPosition));
}

test("each limb segment carries its helpers on its own line at SOMA-X's fractions", (): void => {
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const helpers: IAutoMovieHelperBone[] = deriveHumanBodyRig(rest);
  assert.equal(helpers.length, 2 * 4 * 4);
  assert.equal(
    new Set(helpers.map((helper: IAutoMovieHelperBone): string => helper.bone)).size,
    helpers.length,
  );
  for (const segment of HUMAN_TWIST_SEGMENTS) {
    const start: IAutoMovieResolvedBone = boneOf(rest, segment.start);
    const span: Vector3 = spanOf(rest, segment.start, segment.tip);
    const turn: Quaternion = quaternion(start.worldRotation);
    segment.fractions.forEach((fraction: number, i: number): void => {
      const helper: IAutoMovieHelperBone = helpers.find(
        (candidate: IAutoMovieHelperBone): boolean =>
          candidate.bone === `${segment.start}Twist${i + 1}`,
      )!;
      assert.equal(helper.parent, start.bone);
      assert.equal(helper.segmentTwist!.fraction, fraction);
      assert.deepEqual(helper.constraint, { flexion: null, abduction: null, twist: null });
      const place: Vector3 = vector(helper.rest.translation).applyQuaternion(turn);
      assert.ok(place.distanceTo(span.clone().multiplyScalar(fraction)) < 1e-12);
      const axis: Vector3 = new Vector3(1, 0, 0)
        .applyQuaternion(quaternion(helper.rest.rotation))
        .applyQuaternion(turn);
      assert.ok(axis.distanceTo(span.clone().normalize()) < 1e-12);
    });
  }
});

test("a neck shares its twist by one row, with as many helpers as the row has places", (): void => {
  const neck: IHumanTwistSegment = {
    start: "neck", tip: "head", parent: "chest", spreadsEnd: true, carriesEnd: false, fractions: [0.25, 0.75],
  };
  const helpers: IAutoMovieHelperBone[] = deriveHumanBodyRig(restBonesOf(1), [neck]);
  assert.deepEqual(helpers.map(({ bone }) => bone), ["neckTwist1", "neckTwist2"]);
  for (const { parent, segmentTwist } of helpers) {
    assert.equal(parent, "neck");
    assert.deepEqual([segmentTwist!.parent, segmentTwist!.end], ["chest", "head"]);
  }
});

test("helpers scale with the body while their turns and fractions stay fixed", (): void => {
  const base: IAutoMovieHelperBone[] = deriveHumanBodyRig(restBonesOf(1));
  const larger: IAutoMovieHelperBone[] = deriveHumanBodyRig(restBonesOf(2));
  for (const [i, helper] of base.entries()) {
    const other: IAutoMovieHelperBone = larger[i]!;
    assert.equal(other.bone, helper.bone);
    assert.deepEqual(other.segmentTwist, helper.segmentTwist);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(
        2 * helper.rest.translation[axis] - other.rest.translation[axis],
      ) < 1e-12);
    for (const axis of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(other.rest.rotation[axis] - helper.rest.rotation[axis]) < 1e-12);
  }
});

test("a collapsed elbow cannot publish a nonfinite helper frame", (): void => {
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const elbow: IAutoMovieResolvedBone = boneOf(rest, "rightLowerArm");
  assert.throws(
    (): IAutoMovieHelperBone[] =>
      deriveHumanBodyRig(rest.map(
        (bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone =>
          bone.bone === "rightHand"
            ? { ...bone, worldPosition: elbow.worldPosition }
            : bone,
      )),
    /rightLowerArm.*rightHand/,
  );
});

/**
 * Turning some bones rigidly about a segment's line leaves each helper turned
 * about that line by its own share of the angle.
 */
function assertShares(
  limb: string,
  turned: readonly string[],
  share: (fraction: number) => number,
): void {
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const helpers: IAutoMovieHelperBone[] = deriveHumanBodyRig(rest);
  const read: ReturnType<typeof AutoMovieGeometrySkinning.prepareHelperLocals> =
    AutoMovieGeometrySkinning.prepareHelperLocals(helpers, rest);
  for (const side of SIDES)
    for (const angle of [-1.9, 0.83]) {
      const segment: IHumanTwistSegment = HUMAN_TWIST_SEGMENTS.find(({ start }) => start === side + limb)!;
      const axis: Vector3 = spanOf(rest, segment.start, segment.tip)
        .normalize();
      const turn: Quaternion = new Quaternion().setFromAxisAngle(axis, angle);
      const names: ReadonlySet<AutoMovieHumanoidBone> = new Set(
        turned.map((name: string): AutoMovieHumanoidBone =>
          (side + name) as AutoMovieHumanoidBone),
      );
      const posed: IAutoMovieResolvedBone[] = rest.map(
        (bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone => {
          if (!names.has(bone.bone)) return bone;
          const { x, y, z, w }: Quaternion =
            turn.clone().multiply(quaternion(bone.worldRotation));
          return { ...bone, worldRotation: { x, y, z, w } };
        },
      );
      const locals: readonly IAutoMovieTransform[] = read({}, posed);
      helpers.forEach((helper: IAutoMovieHelperBone, i: number): void => {
        if (helper.parent !== segment.start) return;
        const before: Quaternion = quaternion(boneOf(rest, helper.parent).worldRotation)
          .multiply(quaternion(helper.rest.rotation));
        const after: Quaternion = quaternion(boneOf(posed, helper.parent).worldRotation)
          .multiply(quaternion(locals[i]!.rotation));
        const expected: Quaternion = new Quaternion()
          .setFromAxisAngle(axis, angle * share(helper.segmentTwist!.fraction))
          .multiply(before);
        assert.ok(
          1 - Math.abs(expected.dot(after)) < 1e-12,
          `${helper.bone} at ${angle}`,
        );
      });
    }
}

const [UPPER_ARM, LOWER_ARM, UPPER_LEG, LOWER_LEG] = ["UpperArm", "LowerArm", "UpperLeg", "LowerLeg"] as const;

test("a turned arm or thigh winds up from its root to its far end", (): void => {
  for (const [segment, bones] of [
    [UPPER_ARM, ["UpperArm", "LowerArm", "Hand"]],
    [UPPER_LEG, ["UpperLeg", "LowerLeg", "Foot"]],
  ] as const)
    assertShares(segment, bones, (fraction: number): number => fraction);
});

test("a shin that turns at the knee leaves the thigh as it is", (): void => {
  assertShares(UPPER_LEG, ["LowerLeg", "Foot"], (): number => 0);
});

test("pronation held by the forearm bone or by the hand winds the forearm alike", (): void => {
  for (const bones of [["LowerArm", "Hand"], ["Hand"]])
    assertShares(LOWER_ARM, bones, (fraction: number): number => fraction);
});

test("a turned foot winds the shin, and a turned shin winds the thigh", (): void => {
  assertShares(LOWER_LEG, ["Foot"], (fraction: number): number => fraction);
  assertShares(UPPER_LEG, ["LowerLeg"], (fraction: number): number => fraction);
});

test("the knee's own turn stays whole along the shin and the elbow never winds the arm", (): void => {
  assertShares(LOWER_LEG, ["LowerLeg", "Foot"], (): number => 1);
  assertShares(UPPER_ARM, ["LowerArm", "Hand"], (): number => 0);
});
