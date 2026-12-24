import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion as Q } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import { indexResolvedBones } from "../indexResolvedBones";
import { prepareResolvePose } from "../../pose-resolution/prepareResolvePose";

import type { IArticulatedJacobianMassSegment } from "./IArticulatedJacobianMassSegment";
import type { IArticulatedJacobianVariable } from "./IArticulatedJacobianVariable";
import { prepareArticulatedJacobian } from "./prepareArticulatedJacobian";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 };
const UNIT_SCALE = { x: 1, y: 1, z: 1 };

function makeBone(
  bone: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  tx: number,
  ty: number,
  tz: number,
): IAutoMovieBone {
  return {
    bone,
    parent,
    rest: {
      translation: { x: tx, y: ty, z: tz },
      rotation: IDENTITY_ROT,
      scale: UNIT_SCALE,
    },
    constraint: null,
  };
}

describe("prepareArticulatedJacobian", () => {
  for (const variant of [
    {
      name: "flexion-abduction-twist with signed rest frame",
      axes: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
        rotationOrder: "flexion-abduction-twist" as const,
      },
      restFrame: {
        flexion: { sign: -1 as const, neutral: 10 },
        abduction: { sign: 1 as const, neutral: -5 },
        twist: { sign: -1 as const, neutral: 7 },
      },
    },
    {
      name: "abduction-flexion-twist with distal twist",
      axes: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
        twistPlacement: "distal" as const,
      },
      restFrame: undefined,
    },
    {
      name: "abduction-flexion-twist with proximal twist",
      axes: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
        twistPlacement: "proximal" as const,
      },
      restFrame: undefined,
    },
  ]) {
    test(`matches central finite differences (${variant.name}) with zero extra FK calls`, () => {
      const skeleton: IAutoMovieSkeleton = {
        id: "arm-chain",
        bones: [
          makeBone("hips", null, 0, 1, 0),
          makeBone("spine", "hips", 0, 0.2, 0),
          makeBone("leftUpperArm", "spine", 0.18, 0.3, 0),
          makeBone("leftLowerArm", "leftUpperArm", 0, -0.3, 0),
          makeBone("leftHand", "leftLowerArm", 0, -0.25, 0),
        ],
      };
      const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {
        spine: variant.axes,
        leftUpperArm: variant.axes,
        leftLowerArm: variant.axes,
      };
      const restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>> =
        variant.restFrame !== undefined
          ? { leftUpperArm: variant.restFrame }
          : {};

      const variables: readonly IArticulatedJacobianVariable[] = [
        { type: "rootTranslation", axis: { x: 1, y: 0, z: 0 } },
        { type: "rootRotation", axis: { x: 0, y: 1, z: 0 }, frame: "world" },
        { type: "joint", bone: "spine", axis: "flexion" },
        { type: "joint", bone: "leftUpperArm", axis: "flexion" },
        { type: "joint", bone: "leftUpperArm", axis: "abduction" },
        { type: "joint", bone: "leftUpperArm", axis: "twist" },
        { type: "joint", bone: "leftLowerArm", axis: "flexion" },
      ];

      const rawResolve = prepareResolvePose(skeleton, jointAxes, restFrames);
      let fkCalls: number = 0;
      const yawAxis = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
      const baseRootPos: IAutoMovieVector3 = { x: 0.3, y: 0.1, z: -0.2 };
      const baseRootRot = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(12);
      const localTip: IAutoMovieVector3 = { x: 0.04, y: -0.1, z: 0.03 };
      const localDir: IAutoMovieVector3 = V.normalize({ x: 0.3, y: -0.5, z: 0.8 });
      const dirScale: number = 0.25;
      const segments: readonly IArticulatedJacobianMassSegment[] = [
        { bone: "hips", mass: 12, localCenter: { x: 0, y: 0.05, z: 0 } },
        { bone: "spine", mass: 18, localCenter: { x: 0, y: 0.15, z: 0.02 } },
        { bone: "leftUpperArm", mass: 2.5, localCenter: { x: 0, y: -0.14, z: 0 } },
        { bone: "leftLowerArm", mass: 1.6, localCenter: { x: 0, y: -0.12, z: 0 } },
        { bone: "leftHand", mass: 0.6, localCenter: { x: 0, y: -0.05, z: 0 } },
      ];

      function poseFrom(x: readonly number[]): {
        root: IAutoMovieRigidTransform;
        joints: IAutoMovieJointPose[];
        bones: ReturnType<typeof indexResolvedBones>;
        tip: IAutoMovieVector3;
        dir: IAutoMovieVector3;
        com: IAutoMovieVector3;
      } {
        ++fkCalls;
        const root: IAutoMovieRigidTransform = {
          position: { x: baseRootPos.x + x[0]!, y: baseRootPos.y, z: baseRootPos.z },
          rotation: Q.multiply(yawAxis(x[1]!), baseRootRot),
        };
        const joints: IAutoMovieJointPose[] = [
          { bone: "spine", flexion: x[2]!, abduction: 5, twist: -8 },
          { bone: "leftUpperArm", flexion: x[3]!, abduction: x[4]!, twist: x[5]! },
          { bone: "leftLowerArm", flexion: x[6]!, abduction: 0, twist: 15 },
        ];
        const bones = indexResolvedBones(
          rawResolve({ skeleton: skeleton.id, root: null, joints }),
        );
        const hand = bones[BONE_INDEX.leftHand]!;
        const handWorldPos = V.add(root.position, Q.rotateVector(root.rotation, hand.worldPosition));
        const handWorldRot = Q.multiply(root.rotation, hand.worldRotation);
        const tip = V.add(handWorldPos, Q.rotateVector(handWorldRot, localTip));
        const dir = V.scale(Q.rotateVector(handWorldRot, localDir), dirScale);
        let totalM: number = 0;
        let cx: number = 0, cy: number = 0, cz: number = 0;
        for (const seg of segments) {
          const b = bones[BONE_INDEX[seg.bone]]!;
          const bp = V.add(root.position, Q.rotateVector(root.rotation, b.worldPosition));
          const br = Q.multiply(root.rotation, b.worldRotation);
          const wc = V.add(bp, Q.rotateVector(br, seg.localCenter));
          totalM += seg.mass;
          cx += seg.mass * wc.x;
          cy += seg.mass * wc.y;
          cz += seg.mass * wc.z;
        }
        return {
          root,
          joints,
          bones,
          tip,
          dir,
          com: { x: cx / totalM, y: cy / totalM, z: cz / totalM },
        };
      }

      const jac = prepareArticulatedJacobian({
        skeleton,
        jointAxes,
        restFrames,
        variables,
      });

      const q0: number[] = [0.2, 25, 18, 35, 22, -14, 48];
      fkCalls = 0;
      const base = poseFrom(q0);
      assert.equal(fkCalls, 1, "one FK pass for pose");

      const evalCtx = jac.evaluate({
        root: base.root,
        bonesInRootFrame: true,
        joints: base.joints,
        bones: base.bones,
      });
      const rows: number[][] = Array.from({ length: 9 }, () =>
        new Array<number>(variables.length).fill(0),
      );
      evalCtx.pointRows("leftHand", base.tip, rows, 0);
      evalCtx.directionRows(
        "leftHand",
        V.scale(base.dir, 1 / dirScale),
        dirScale,
        rows,
        3,
      );
      evalCtx.comRows(segments, rows, 6);
      assert.equal(fkCalls, 1, "analytic Jacobian triggers zero extra FK calls");

      // The largest third derivative of a point that turns by degrees is its reach
      // times the cube of a degree. Fewer than 2^8 roundings of the reach enter a pose.
      const h: number = 1e-2;
      const reach: number =
        Math.hypot(baseRootPos.x, baseRootPos.y, baseRootPos.z) +
        Math.hypot(localTip.x, localTip.y, localTip.z) +
        skeleton.bones.reduce((sum, { rest: { translation: t } }) => sum + Math.hypot(t.x, t.y, t.z), 0);
      const bound: number =
        (reach * (Math.PI / 180) ** 3 * h * h) / 6 + (2 ** 8 * Number.EPSILON * reach) / h;
      for (let i: number = 0; i < variables.length; ++i) {
        const up: number[] = [...q0];
        const dn: number[] = [...q0];
        up[i] = q0[i]! + h;
        dn[i] = q0[i]! - h;
        const pUp = poseFrom(up);
        const pDn = poseFrom(dn);
        const expected: number[] = [
          (pUp.tip.x - pDn.tip.x) / (2 * h),
          (pUp.tip.y - pDn.tip.y) / (2 * h),
          (pUp.tip.z - pDn.tip.z) / (2 * h),
          (pUp.dir.x - pDn.dir.x) / (2 * h),
          (pUp.dir.y - pDn.dir.y) / (2 * h),
          (pUp.dir.z - pDn.dir.z) / (2 * h),
          (pUp.com.x - pDn.com.x) / (2 * h),
          (pUp.com.y - pDn.com.y) / (2 * h),
          (pUp.com.z - pDn.com.z) / (2 * h),
        ];
        for (let r: number = 0; r < 9; ++r) {
          assert.ok(
            Math.abs(rows[r]![i]! - expected[r]!) <= bound,
            `row ${r} col ${i}: analytic ${rows[r]![i]} vs fd ${expected[r]}`,
          );
        }
      }
    });
  }
});
