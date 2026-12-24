import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import { skeletonJointAxes } from "../joint-axes/skeletonJointAxes";
import { validateClinicalJointAxesBasis } from "../joint-axes/validateClinicalJointAxesBasis";
import type { IJointComposer } from "../joint-rotation/IJointComposer";
import type { IArticulatedJacobianConfig } from "./IArticulatedJacobianConfig";
import type { IArticulatedJacobianEvaluation } from "./IArticulatedJacobianEvaluation";
import type { IArticulatedJacobianMassSegment } from "./IArticulatedJacobianMassSegment";
import type { IArticulatedJacobianPoseInput } from "./IArticulatedJacobianPoseInput";
import type { IArticulatedJacobianReader } from "./IArticulatedJacobianReader";
import type { IArticulatedJacobianScrew } from "./IArticulatedJacobianScrew";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const BONE_COUNT: number = Object.keys(BONE_INDEX).length;
const DEG2RAD: number = AutoMovieGeometryQuaternion.DEG2RAD;
const inverse = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;
const prepareJointToQuaternionOnBasis =
  AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis;

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY_ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const CLINICAL_ORDER_FAT: readonly AutoMovieClinicalAxis[] = [
  "flexion",
  "abduction",
  "twist",
];
const CLINICAL_ORDER_AFT: readonly AutoMovieClinicalAxis[] = [
  "abduction",
  "flexion",
  "twist",
];
const CLINICAL_ORDER_TAF: readonly AutoMovieClinicalAxis[] = [
  "twist",
  "abduction",
  "flexion",
];

/**
 * Prepare an analytic articulated Jacobian reader over one forward-kinematics
 * pass, with zero finite-difference calls.
 *
 * Follows Pinocchio (`stack-of-tasks/pinocchio@b4a22836a5`, BSD-2-Clause,
 * `include/pinocchio/src/algorithm/jacobian.hxx:54-60,213-240`,
 * `frames.hxx:164-174,230-260`, `center-of-mass.hxx:16-54`): in the
 * `LOCAL_WORLD_ALIGNED` representation, each revolute variable `j` with world
 * unit axis `w_j` and world joint origin `o_j` contributes `w_j × (p - o_j)`
 * to any descendant point `p` and `w_j × d` to any descendant direction `d`
 * (scaled by `DEG2RAD` for degree coordinates), while the centre-of-mass
 * Jacobian accumulates subtree mass moments once per pose.
 */
export function prepareArticulatedJacobian(
  config: IArticulatedJacobianConfig,
): IArticulatedJacobianReader {
  const { skeleton, variables } = config;
  const n: number = variables.length;

  const parents: Int32Array = new Int32Array(BONE_COUNT);
  parents.fill(-1);
  for (const bone of skeleton.bones) {
    const idx: number = BONE_INDEX[bone.bone];
    parents[idx] = bone.parent === null ? -1 : BONE_INDEX[bone.parent];
  }

  // Flat bone-to-variable ancestor lookup table: affects[boneIdx * n + varIdx] === 1.
  const affects: Uint8Array = new Uint8Array(BONE_COUNT * n);
  const jointAxesMap: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  > = skeletonJointAxes(skeleton, config.jointAxes);

  const preparedVars: IPreparedVar[] = new Array<IPreparedVar>(n);
  for (let i: number = 0; i < n; ++i) {
    const variable = variables[i]!;
    if (variable.type === "joint") {
      const boneIdx: number = BONE_INDEX[variable.bone];
      const given: IAutoMovieJointAxes =
        jointAxesMap[variable.bone] ?? DEFAULT_JOINT_AXES;
      const issues = validateClinicalJointAxesBasis(
        given,
        "articulated jacobian",
      );
      if (issues.length !== 0)
        throw new RangeError(
          `Invalid clinical joint axes on ${variable.bone}: ${issues[0]!.expected}`,
        );
      const basis: IAutoMovieJointAxes = normalizeClinicalJointAxes(
        given,
        "articulated jacobian",
      );
      const restFrame: IAutoMovieRestFrame | undefined =
        config.restFrames?.[variable.bone];
      const compose: IJointComposer = prepareJointToQuaternionOnBasis(
        basis,
        restFrame,
      );
      const order: readonly AutoMovieClinicalAxis[] =
        basis.rotationOrder === "flexion-abduction-twist"
          ? CLINICAL_ORDER_FAT
          : basis.twistPlacement === "distal"
            ? CLINICAL_ORDER_AFT
            : CLINICAL_ORDER_TAF;
      const after: readonly AutoMovieClinicalAxis[] = order.slice(
        order.indexOf(variable.axis) + 1,
      );
      const direction: IAutoMovieVector3 = scale(
        basis[variable.axis],
        restFrame?.[variable.axis]?.sign ?? 1,
      );
      preparedVars[i] = {
        kind: "joint",
        boneIndex: boneIdx,
        direction,
        hasSuffix: after.length !== 0,
        suffixFlexion: after.includes("flexion"),
        suffixAbduction: after.includes("abduction"),
        suffixTwist: after.includes("twist"),
        compose,
      };
      // Mark every bone whose ancestor chain passes through boneIdx.
      for (const bone of skeleton.bones) {
        const targetIdx: number = BONE_INDEX[bone.bone];
        let cursor: number = targetIdx;
        while (cursor >= 0) {
          if (cursor === boneIdx) {
            affects[targetIdx * n + i] = 1;
            break;
          }
          cursor = parents[cursor]!;
        }
      }
    } else if (variable.type === "rootRotation") {
      preparedVars[i] = {
        kind: "rootRotation",
        axis: variable.axis,
        frame: variable.frame,
      };
      for (const bone of skeleton.bones) {
        const targetIdx: number = BONE_INDEX[bone.bone];
        affects[targetIdx * n + i] = 1;
      }
    } else if (variable.type === "rootTranslation") {
      preparedVars[i] = {
        kind: "rootTranslation",
        axis: variable.axis,
      };
      for (const bone of skeleton.bones) {
        const targetIdx: number = BONE_INDEX[bone.bone];
        affects[targetIdx * n + i] = 1;
      }
    } else {
      preparedVars[i] = {
        kind: "propAxis",
        axis: variable.axis,
        origin: variable.origin,
      };
    }
  }

  return {
    variableCount: n,
    evaluate(
      input: IArticulatedJacobianPoseInput,
    ): IArticulatedJacobianEvaluation {
      const rootPos: IAutoMovieVector3 = input.root?.position ?? ZERO;
      const rootRot: IAutoMovieQuaternion =
        input.root?.rotation ?? IDENTITY_ROTATION;
      const inRoot: boolean = input.bonesInRootFrame === true;

      // Index joint poses by bone index for O(1) suffix lookup.
      const jointByBone: (IAutoMovieJointPose | undefined)[] = new Array<
        IAutoMovieJointPose | undefined
      >(BONE_COUNT);
      for (let k: number = 0; k < input.joints.length; ++k) {
        const pose: IAutoMovieJointPose = input.joints[k]!;
        jointByBone[BONE_INDEX[pose.bone]] = pose;
      }

      function boneWorldPosition(boneIdx: number): IAutoMovieVector3 {
        const bone: IAutoMovieResolvedBone = input.bones[boneIdx]!;
        return inRoot
          ? add(rootPos, rotateVector(rootRot, bone.worldPosition))
          : bone.worldPosition;
      }

      function boneWorldRotation(boneIdx: number): IAutoMovieQuaternion {
        const bone: IAutoMovieResolvedBone = input.bones[boneIdx]!;
        return inRoot
          ? multiply(rootRot, bone.worldRotation)
          : bone.worldRotation;
      }

      const screws: IArticulatedJacobianScrew[] =
        new Array<IArticulatedJacobianScrew>(n);
      for (let i: number = 0; i < n; ++i) {
        const spec: IPreparedVar = preparedVars[i]!;
        if (spec.kind === "joint") {
          const wRot: IAutoMovieQuaternion = boneWorldRotation(spec.boneIndex);
          const wPos: IAutoMovieVector3 = boneWorldPosition(spec.boneIndex);
          let axisRot: IAutoMovieQuaternion = wRot;
          if (spec.hasSuffix) {
            const pose: IAutoMovieJointPose | undefined =
              jointByBone[spec.boneIndex];
            if (pose !== undefined) {
              // R = parent · rest · prefix · R_axis · suffix => R · suffix^{-1} carries axis.
              const suffix: IAutoMovieQuaternion = spec.compose({
                flexion: spec.suffixFlexion ? pose.flexion : null,
                abduction: spec.suffixAbduction ? pose.abduction : null,
                twist: spec.suffixTwist ? pose.twist : null,
              });
              axisRot = multiply(wRot, inverse(suffix));
            }
          }
          screws[i] = {
            axis: rotateVector(axisRot, spec.direction),
            origin: wPos,
            linear: false,
          };
        } else if (spec.kind === "rootRotation") {
          const axis: IAutoMovieVector3 =
            spec.frame === "world"
              ? spec.axis
              : spec.frame === "facing"
                ? rotateVector(input.facing ?? rootRot, spec.axis)
                : rotateVector(rootRot, spec.axis);
          screws[i] = {
            axis,
            origin: rootPos,
            linear: false,
          };
        } else if (spec.kind === "rootTranslation") {
          screws[i] = {
            axis: spec.axis,
            origin: ZERO,
            linear: true,
          };
        } else {
          const prop: IAutoMovieRigidTransform | undefined = input.propFrame;
          const axis: IAutoMovieVector3 =
            spec.origin === "prop" && prop !== undefined
              ? rotateVector(prop.rotation, spec.axis)
              : spec.axis;
          const origin: IAutoMovieVector3 =
            spec.origin === "prop" && prop !== undefined ? prop.position : ZERO;
          screws[i] = {
            axis,
            origin,
            linear: false,
          };
        }
      }

      return {
        screws,
        pointRows(
          bone: AutoMovieHumanoidBone | null,
          worldPoint: IAutoMovieVector3,
          outRows: number[][],
          rowOffset: number,
          scaleFactor: number = 1,
        ): void {
          const r0: number[] = outRows[rowOffset]!;
          const r1: number[] = outRows[rowOffset + 1]!;
          const r2: number[] = outRows[rowOffset + 2]!;
          const base: number = bone === null ? -1 : BONE_INDEX[bone] * n;
          const rotScale: number = DEG2RAD * scaleFactor;
          for (let i: number = 0; i < n; ++i) {
            const spec: IPreparedVar = preparedVars[i]!;
            const activeVar: boolean =
              bone === null
                ? spec.kind === "propAxis" ||
                  spec.kind === "rootRotation" ||
                  spec.kind === "rootTranslation"
                : affects[base + i] === 1;
            if (!activeVar) {
              r0[i] = 0;
              r1[i] = 0;
              r2[i] = 0;
              continue;
            }
            const screw: IArticulatedJacobianScrew = screws[i]!;
            if (screw.linear) {
              r0[i] = screw.axis.x * scaleFactor;
              r1[i] = screw.axis.y * scaleFactor;
              r2[i] = screw.axis.z * scaleFactor;
            } else {
              const offset: IAutoMovieVector3 = subtract(
                worldPoint,
                screw.origin,
              );
              const col: IAutoMovieVector3 = cross(screw.axis, offset);
              r0[i] = col.x * rotScale;
              r1[i] = col.y * rotScale;
              r2[i] = col.z * rotScale;
            }
          }
        },
        directionRows(
          bone: AutoMovieHumanoidBone | null,
          worldDir: IAutoMovieVector3,
          scaleFactor: number,
          outRows: number[][],
          rowOffset: number,
        ): void {
          const r0: number[] = outRows[rowOffset]!;
          const r1: number[] = outRows[rowOffset + 1]!;
          const r2: number[] = outRows[rowOffset + 2]!;
          const base: number = bone === null ? -1 : BONE_INDEX[bone] * n;
          const rotScale: number = DEG2RAD * scaleFactor;
          for (let i: number = 0; i < n; ++i) {
            const spec: IPreparedVar = preparedVars[i]!;
            const screw: IArticulatedJacobianScrew = screws[i]!;
            const activeVar: boolean =
              !screw.linear &&
              (bone === null
                ? spec.kind === "propAxis" || spec.kind === "rootRotation"
                : affects[base + i] === 1);
            if (!activeVar) {
              r0[i] = 0;
              r1[i] = 0;
              r2[i] = 0;
              continue;
            }
            const col: IAutoMovieVector3 = cross(screw.axis, worldDir);
            r0[i] = col.x * rotScale;
            r1[i] = col.y * rotScale;
            r2[i] = col.z * rotScale;
          }
        },
        comRows(
          segments: readonly IArticulatedJacobianMassSegment[],
          outRows: number[][],
          rowOffset: number,
        ): void {
          const r0: number[] = outRows[rowOffset]!;
          const r1: number[] = outRows[rowOffset + 1]!;
          const r2: number[] = outRows[rowOffset + 2]!;
          let totalMass: number = 0;
          const segCount: number = segments.length;
          const segBoneIdx: Int32Array = new Int32Array(segCount);
          const segMass: Float64Array = new Float64Array(segCount);
          const segX: Float64Array = new Float64Array(segCount);
          const segY: Float64Array = new Float64Array(segCount);
          const segZ: Float64Array = new Float64Array(segCount);
          for (let s: number = 0; s < segCount; ++s) {
            const seg: IArticulatedJacobianMassSegment = segments[s]!;
            const bIdx: number = BONE_INDEX[seg.bone];
            const bPos: IAutoMovieVector3 = boneWorldPosition(bIdx);
            const bRot: IAutoMovieQuaternion = boneWorldRotation(bIdx);
            const worldCenter: IAutoMovieVector3 = add(
              bPos,
              rotateVector(bRot, seg.localCenter),
            );
            segBoneIdx[s] = bIdx;
            segMass[s] = seg.mass;
            segX[s] = worldCenter.x;
            segY[s] = worldCenter.y;
            segZ[s] = worldCenter.z;
            totalMass += seg.mass;
          }
          if (totalMass <= 0) {
            for (let i: number = 0; i < n; ++i) {
              r0[i] = 0;
              r1[i] = 0;
              r2[i] = 0;
            }
            return;
          }
          const invMass: number = 1 / totalMass;
          const rotScale: number = DEG2RAD * invMass;
          for (let i: number = 0; i < n; ++i) {
            const screw: IArticulatedJacobianScrew = screws[i]!;
            let subMass: number = 0;
            let mx: number = 0;
            let my: number = 0;
            let mz: number = 0;
            for (let s: number = 0; s < segCount; ++s) {
              if (affects[segBoneIdx[s]! * n + i] !== 1) continue;
              const m: number = segMass[s]!;
              subMass += m;
              mx += m * segX[s]!;
              my += m * segY[s]!;
              mz += m * segZ[s]!;
            }
            if (subMass === 0) {
              r0[i] = 0;
              r1[i] = 0;
              r2[i] = 0;
              continue;
            }
            if (screw.linear) {
              const share: number = subMass * invMass;
              r0[i] = screw.axis.x * share;
              r1[i] = screw.axis.y * share;
              r2[i] = screw.axis.z * share;
            } else {
              // Pinocchio center-of-mass.hxx:43-54: subtree mass moment
              // (1/M) * w x (sum(m_s c_s) - M_sub * o).
              const ox: number = mx - subMass * screw.origin.x;
              const oy: number = my - subMass * screw.origin.y;
              const oz: number = mz - subMass * screw.origin.z;
              const col: IAutoMovieVector3 = cross(screw.axis, {
                x: ox,
                y: oy,
                z: oz,
              });
              r0[i] = col.x * rotScale;
              r1[i] = col.y * rotScale;
              r2[i] = col.z * rotScale;
            }
          }
        },
      };
    },
  };
}

type IPreparedVar =
  | {
      readonly kind: "joint";
      readonly boneIndex: number;
      readonly direction: IAutoMovieVector3;
      readonly hasSuffix: boolean;
      readonly suffixFlexion: boolean;
      readonly suffixAbduction: boolean;
      readonly suffixTwist: boolean;
      readonly compose: IJointComposer;
    }
  | {
      readonly kind: "rootRotation";
      readonly axis: IAutoMovieVector3;
      readonly frame: "world" | "facing" | "root";
    }
  | {
      readonly kind: "rootTranslation";
      readonly axis: IAutoMovieVector3;
    }
  | {
      readonly kind: "propAxis";
      readonly axis: IAutoMovieVector3;
      readonly origin: "prop" | "world";
    };
