import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { test } from "vitest";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import type { IHumanBone } from "../skin-rig/IHumanBone";
import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { stateSkinHelper } from "../skin-rig/stateSkinHelper";
import { prepareTwistShares } from "../skin-weights/prepareTwistShares";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { HUMAN_TWIST_SEGMENTS } from "./HUMAN_TWIST_SEGMENTS";
import type { IHumanTwistSegment } from "./IHumanTwistSegment";
import { deriveHumanBodyRig } from "./deriveHumanBodyRig";

type Side = "left" | "right";

const SIDES: readonly Side[] = ["left", "right"];

/** The bones of the tube figure, each after its parent. */
function tubeBones(): readonly Pick<IHumanBone, "bone" | "parent" | "rest">[] {
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  return deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(createHumanSkinTubeFace().mouth),
  ).skeleton.bones;
}

/** The rest bones of the tube figure, its rest offsets scaled. */
function restBonesOf(scale: number): IAutoMovieResolvedBone[] {
  const placed: Map<string, IAutoMovieResolvedBone> = new Map();
  for (const { bone, parent, rest } of tubeBones()) {
    const carrier: IAutoMovieResolvedBone | undefined = parent === null ? undefined : placed.get(parent);
    const turn: Quaternion = carrier ? quaternion(carrier.worldRotation) : new Quaternion();
    const place: Vector3 = vector(rest.translation).multiplyScalar(scale).applyQuaternion(turn);
    if (carrier) place.add(vector(carrier.worldPosition));
    const { x, y, z, w }: Quaternion = turn.multiply(quaternion(rest.rotation));
    placed.set(bone, {
      bone,
      localRotation: rest.rotation,
      worldPosition: { x: place.x, y: place.y, z: place.z },
      worldRotation: { x, y, z, w },
    });
  }
  return [...placed.values()];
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

test("each limb segment carries its helpers on its own line at the places of its row", (): void => {
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const helpers: IHumanHelper[] = deriveHumanBodyRig(rest);
  assert.equal(helpers.length, HUMAN_TWIST_SEGMENTS.flatMap(({ fractions }) => fractions!).length);
  assert.equal(
    new Set(helpers.map((helper: IHumanHelper): string => helper.bone)).size,
    helpers.length,
  );
  for (const segment of HUMAN_TWIST_SEGMENTS) {
    const start: IAutoMovieResolvedBone = boneOf(rest, segment.start);
    const span: Vector3 = spanOf(rest, segment.start, segment.tip);
    const turn: Quaternion = quaternion(start.worldRotation);
    segment.fractions!.forEach((fraction: number, i: number): void => {
      const helper: IHumanHelper = helpers.find(
        (candidate: IHumanHelper): boolean =>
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
  const helpers: IHumanHelper[] = deriveHumanBodyRig(restBonesOf(1), [neck]);
  assert.deepEqual(helpers.map(({ bone }) => bone), ["neckTwist1", "neckTwist2"]);
  for (const { parent, segmentTwist } of helpers) {
    assert.equal(parent, "neck");
    assert.deepEqual([segmentTwist!.parent, segmentTwist!.end], ["chest", "head"]);
  }
});

test("a row without places spreads its twist evenly from one end to the other", (): void => {
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const helpers: IHumanHelper[] = deriveHumanBodyRig(rest, [
    { start: "neck", tip: "head", parent: "chest", spreadsEnd: true, carriesEnd: false },
  ]);
  const shares = prepareTwistShares(rest, helpers).get("neck")!;
  const root: Vector3 = vector(boneOf(rest, "neck").worldPosition);
  const span: Vector3 = spanOf(rest, "neck", "head");
  for (const way of [0, 0.2, 0.5, 0.9, 1]) {
    const { x, y, z }: Vector3 = root.clone().addScaledVector(span, way);
    // Each helper takes the twist by its own fraction, so the shares of the skin make its part of it.
    const taken: number = shares({ x, y, z }).reduce((sum, { bone, share }) =>
      sum + share * helpers.find((helper) => helper.bone === bone)!.segmentTwist!.fraction, 0);
    assert.ok(Math.abs(taken - way) < 1e-9);
  }
});

test("helpers scale with the body while their turns and fractions stay fixed", (): void => {
  const base: IHumanHelper[] = deriveHumanBodyRig(restBonesOf(1));
  const larger: IHumanHelper[] = deriveHumanBodyRig(restBonesOf(2));
  for (const [i, helper] of base.entries()) {
    const other: IHumanHelper = larger[i]!;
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
    (): IHumanHelper[] =>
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
 * Turning one bone, with all that hangs on it, about a segment's line leaves each
 * helper turned about that line by its own share of the angle.
 */
function assertShares(
  limb: string,
  turned: string,
  share: (fraction: number) => number,
): void {
  const bones: ReturnType<typeof tubeBones> = tubeBones();
  const rest: IAutoMovieResolvedBone[] = restBonesOf(1);
  const helpers: IHumanHelper[] = deriveHumanBodyRig(rest);
  for (const side of SIDES)
    for (const angle of [-1.9, 0.83]) {
      const segment: IHumanTwistSegment = HUMAN_TWIST_SEGMENTS.find(({ start }) => start === side + limb)!;
      const axis: Vector3 = spanOf(rest, segment.start, segment.tip)
        .normalize();
      const { x, y, z }: Vector3 = axis.clone()
        .applyQuaternion(quaternion(boneOf(rest, side + turned).worldRotation).invert());
      const root = bones.find(({ parent }) => parent === null)!.rest;
      const poser: RigPose.IRigPoser = RigPose.prepareRigPoser({
        rig: {
          type: "rig",
          id: "tube",
          links: [...bones, ...helpers].map(({ bone }) => ({ id: bone, mass: null, solids: [] })),
          joints: [
            ...bones.flatMap(({ bone, parent, rest: { translation, rotation } }): IAutoMovieRigJoint[] =>
              parent === null ? [] : [{
                id: bone,
                parent,
                child: bone,
                frame: { position: translation, rotation },
                motion: {
                  type: "axes",
                  axes: bone === side + turned
                    ? [{ id: "turn", motion: "turn", direction: { x, y, z }, range: null, rest: 0 }]
                    : [],
                },
              }]),
            ...helpers.map(stateSkinHelper),
          ],
        },
        root: { position: root.translation, rotation: root.rotation },
        twists: helpers.map(({ bone, parent, segmentTwist }) => {
          const { carriesEnd, ...twist }: IHumanHelper.ISegmentTwist = segmentTwist!;
          return {
            ...twist,
            follower: { of: bone, axis: "twist" },
            segment: parent,
            ...(carriesEnd && { carriesEnd: true as const }),
          };
        }),
      });
      const posed: readonly IAutoMovieResolvedBone[] = RigPose.linkBones(
        poser.rig,
        poser.pose({
          root: null,
          values: [{ coordinate: { of: side + turned, axis: "turn" }, value: (angle * 180) / Math.PI }],
        }).frames,
      );
      helpers.forEach((helper: IHumanHelper): void => {
        if (helper.parent !== segment.start) return;
        const before: Quaternion = quaternion(boneOf(rest, helper.parent).worldRotation)
          .multiply(quaternion(helper.rest.rotation));
        const after: Quaternion = quaternion(boneOf(posed, helper.bone).worldRotation);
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
  for (const segment of [UPPER_ARM, UPPER_LEG])
    assertShares(segment, segment, (fraction: number): number => fraction);
});

test("a shin that turns at the knee leaves the thigh as it is", (): void => {
  assertShares(UPPER_LEG, LOWER_LEG, (): number => 0);
});

test("pronation held by the forearm bone or by the hand winds the forearm alike", (): void => {
  for (const bone of [LOWER_ARM, "Hand"])
    assertShares(LOWER_ARM, bone, (fraction: number): number => fraction);
});

test("a turned foot winds the shin", (): void => {
  assertShares(LOWER_LEG, "Foot", (fraction: number): number => fraction);
});

test("the knee's own turn stays whole along the shin and the elbow never winds the arm", (): void => {
  assertShares(LOWER_LEG, LOWER_LEG, (): number => 1);
  assertShares(UPPER_ARM, LOWER_ARM, (): number => 0);
});
