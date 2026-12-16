import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEntryState,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { motionHumanBody } from "../../test/human/motionHumanBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import type { IOverheadPartnerHandGapProps } from "./IOverheadPartnerHandGapProps";
import { probes } from "./place-over-head-hand-gap/probes";
import { placeOverHeadHandGap } from "./placeOverHeadHandGap";
import { readOverheadDresser } from "./prepare-human-neck-loop-course/readOverheadDresser";
import { readOverheadRecipient } from "./prepare-human-neck-loop-course/readOverheadRecipient";
import { target } from "./prepare-human-neck-loop-course/target";

describe("neck loop projection", () => {
  test("both held wrists retain the complete posed profile's probes in order", (): void => {
    const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const entry: IAutoMovieMotionHumanEntryState = motionActionContext(body, {}).entry;
    const full: IAutoMovieResolvedBones = body.poseResolution.resolveMap(entry.pose);
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanColliderPlacement(body)(full);
    const dresser: ReturnType<typeof readOverheadDresser> =
      readOverheadDresser(body, entry.pose, "left", true);
    assert.deepEqual(dresser.adjusted, []);
    assert.equal(dresser.pose[AutoMovieCoreBoneIndex.leftFoot], undefined);
    for (const side of ["left", "right"] as const) {
      const wrist: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.bone(
        full[AutoMovieCoreBoneIndex[`${side}Hand`]]!,
      );
      const relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
        AutoMovieCoreRigidTransform.prepareRelative(wrist);
      const expected: IAutoMovieVector3[] = [];
      for (const [i, part] of placed.entries())
        if (part.bone.startsWith(side) && /Hand|Thumb|Index|Middle|Ring|Little/u.test(part.bone))
          expected.push(...body.tangle.parts[i]!.probes.map(
            AutoMovieCoreRigidTransform.preparePoint(relative(part.pose)),
          ));
      assert.ok(expected.length > 0);
      assert.deepEqual(probes(body, dresser.pose, dresser.hands[side]), expected);
    }
  });

  test("one profile pass keeps rest ordinals across missing bones and repeated hands", (): void => {
    const original: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
    const entry: IAutoMovieMotionHumanEntryState = motionActionContext(original, {}).entry;
    const reads: number[] = [];
    const demands: AutoMovieHumanoidBone[][] = [];
    const adjusted: IAutoMoviePose = prepareAssembleHumanPosture(original)({
      ...entry.posture,
      limbs: {},
      joints: { ...entry.posture.joints, leftIndexProximal: [0.4, 0, 0] },
    }).pose;
    const complete: IAutoMovieResolvedBones = original.poseResolution.resolveMap(adjusted);
    const ancestors: Set<AutoMovieHumanoidBone> = new Set();
    for (let bone: AutoMovieHumanoidBone | null = "leftIndexProximal";
      bone !== null;
      bone = original.bones[AutoMovieCoreBoneIndex[bone]]!.parent
    ) ancestors.add(bone);
    const names: AutoMovieHumanoidBone[] = [
      "hips", "leftHand", "chest", "leftIndexProximal", "leftHand", "rightHand",
    ];
    const segments: IAutoMovieMotionHumanColliders.ISegment[] =
      ["missing", ...names].map((bone: string, i: number): IAutoMovieMotionHumanColliders.ISegment => ({
        bone,
        get offset(): IAutoMovieVector3 {
          reads.push(i);
          return ORIGIN.position;
        },
        rotation: ORIGIN.rotation,
        shapes: [],
      }));
    const parts: IAutoMovieMotionHumanAuditTangleModel.IPart[] = names.map(
      (bone: AutoMovieHumanoidBone, i: number): IAutoMovieMotionHumanAuditTangleModel.IPart => ({
        ...original.tangle.parts[0]!,
        bone,
        probes: [{ x: i, y: 0, z: 0 }],
      }),
    );
    const body: IAutoMovieMotionHumanBody = {
      ...original,
      colliders: { segments, bones: names },
      tangle: { ...original.tangle, parts },
      poseResolution: {
        ...original.poseResolution,
        resolveMap(): never {
          throw new Error("unexpected full dresser projection");
        },
        prepareBones(
          requested: readonly AutoMovieHumanoidBone[],
        ): IAutoMovieSkeletonPoseResolution.IBoneDemand {
          demands.push([...requested].sort());
          const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand =
            original.poseResolution.prepareBones(requested);
          return {
            ...demand,
            map(pose: IAutoMoviePose): IAutoMovieResolvedBones {
              const result: IAutoMovieResolvedBones = demand.map(pose);
              if (requested.includes("rightHand")) assert.equal(pose, entry.pose);
              else {
                assert.deepEqual(pose.joints, adjusted.joints.filter(
                  (joint: IAutoMovieJointPose): boolean => ancestors.has(joint.bone),
                ));
                for (const name of requested) {
                  const index: number = AutoMovieCoreBoneIndex[name];
                  assert.deepEqual(result[index], complete[index]);
                }
              }
              return result;
            },
          };
        },
      },
    };
    const full: IAutoMovieResolvedBones = original.poseResolution.resolveMap(entry.pose);
    for (let i: number = 0; i < 2; ++i)
      prepareHumanColliderPlacement(body)(full);
    const baseline: number = reads.length;
    assert.equal(new Set(reads).size, segments.length);
    reads.length = 0;
    for (const both of [false, true]) {
      const dresser: ReturnType<typeof readOverheadDresser> =
        readOverheadDresser(body, entry.pose, "right", both);
      placeOverHeadHandGap({
        body,
        dresser,
        shapes: [],
        wear: ORIGIN.position,
        posture: entry.posture,
        side: "right",
        other: "left",
        holding: target(ORIGIN),
        grasping: target(ORIGIN),
        assistingFingers: { leftIndexProximal: [0.4, 0, 0] },
        partner: { body: original, bones: full, upper: [] },
      });
      assert.deepEqual(demands, both
        ? [["chest", "leftHand", "leftIndexProximal", "rightHand"]]
        : [["chest", "rightHand"], ["leftHand", "leftIndexProximal"]]);
      assert.deepEqual([...new Set(reads)], [6, 2, 4, 5]);
      assert.equal(reads.length * (2 * segments.length), baseline * 4);
      reads.length = 0;
      demands.length = 0;
      const sparse: IAutoMovieResolvedBones = original.poseResolution.prepareBones(
        ["leftHand"],
      ).map({ skeleton: original.skeleton.id, root: null, joints: [] });
      assert.deepEqual(probes(body, sparse, dresser.hands.left), [
        { x: 1, y: 0, z: 0 }, { x: 4, y: 0, z: 0 },
      ]);
      reads.length = 0;
    }
  });

  test("recipient samples each offset with its own upper profile and region owners", (): void => {
    const original: IAutoMovieMotionHumanBody = motionHumanBody("f-small");
    const pose: IAutoMoviePose = motionActionContext(original, {}).entry.pose;
    const times: number[] = [];
    const demands: AutoMovieHumanoidBone[][] = [];
    const regions: typeof original.surfaces.regions = original.surfaces.regions;
    const body: IAutoMovieMotionHumanBody = {
      ...original,
      surfaces: {
        ...original.surfaces,
        regions: {
          ...regions,
          crown: { ...regions.crown, bone: "hips" },
          nape: { ...regions.nape, bone: "spine" },
          throat: { ...regions.throat, bone: "neck" },
          sternum: { ...regions.sternum, bone: "chest" },
        },
      },
      colliders: {
        bones: ["leftShoulder", "leftFoot"],
        segments: ["leftShoulder", "leftFoot", "leftShoulder"].map(
          (bone: string): IAutoMovieMotionHumanColliders.ISegment =>
            ({ ...original.colliders.segments[0]!, bone }),
        ),
      },
    };
    for (const time of [3, 1, 3]) {
      const recipient: IOverheadPartnerHandGapProps = readOverheadRecipient({
        body,
        prepareBones(requested?: readonly AutoMovieHumanoidBone[]): (t: number) => IAutoMovieResolvedBones {
          assert.ok(requested);
          demands.push([...requested].sort());
          return (t: number): IAutoMovieResolvedBones => {
            times.push(t);
            return original.poseResolution.prepareBones(requested).map(pose);
          };
        },
      }, time);
      assert.deepEqual(recipient.upper, [body.colliders.segments[0], body.colliders.segments[2]]);
      assert.equal(recipient.bones[AutoMovieCoreBoneIndex.leftFoot], undefined);
      assert.deepEqual(demands.pop(), ["chest", "hips", "leftShoulder", "neck", "spine"]);
    }
    assert.deepEqual(times, [3, 1, 3]);
  });
});
