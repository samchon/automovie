import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { ZERO } from "../../vectors/vector3/ZERO";

import { refusedOnUse } from "../joint-axes/refusedOnUse";

import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrameNode } from "./IPoseFrameNode";
import type { IPoseFrames } from "./IPoseFrames";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { createPoseFrames } from "./createPoseFrames";

import { prepareComposePoseFrames } from "./prepareComposePoseFrames";
import { preparePoseFrameTables } from "./preparePoseFrameTables";

const identity = AutoMovieGeometryQuaternion.identity;
const BONE_COUNT = AutoMovieGeometrySkeletonBonesOperations.BONE_COUNT;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const BONE_NAMES = AutoMovieGeometrySkeletonBonesOperations.BONE_NAMES;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;
const NO_JOINT_AXES = AutoMovieGeometryKinematicsOperations.NO_JOINT_AXES;
const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;
const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;

/**
 * Prepare a reader of a pose's joint angles and root transform as fresh bones,
 * composed parent first by the compact composer (`prepareComposePoseFrames`)
 * over the rows the demand keeps, as ozz-animation's `LocalToModelJob`
 * (744eb9d, `src/animation/runtime/local_to_model_job.cc`) composes indexed
 * parent rows.
 *
 * Every authored joint is admitted in order on its bone's composer, and a
 * repeated bone takes the later joint; a bone outside the kept rows
 * contributes no transform. Rotations must be unit quaternions.
 *
 * @param skeleton Rig the pose articulates.
 * @param jointAxes Per-bone clinical axes for the bones that declare none.
 * @param restFrames Per-bone clinical rest frames, where given.
 * @param topology Index of the same, unchanged skeleton.
 * @param requested Output bones, or every reachable bone when omitted; their
 *   ancestors are composed and not returned.
 * @param indexed Whether a bone's output slot is its canonical index rather
 *   than its place in parent-first order.
 * @returns The reader.
 */
export function preparePoseResolution(
  skeleton: IAutoMovieSkeleton,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  indexed: boolean,
): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, jointAxes);
  function admitterOf(
    basis: IAutoMovieJointAxes | undefined,
    frame: IAutoMovieRestFrame | undefined,
  ): IPreparedRigJoint["admitInto"] {
    return refusedOnUse<IPreparedRigJoint["admitInto"]>(
      basis,
      "jointToQuaternion axes",
      (): IPreparedRigJoint["admitInto"] => {
        const effective: IAutoMovieJointAxes = basis ?? DEFAULT_JOINT_AXES;
        return prepareAdmitPreparedJointInto({
          axes: effective,
          basis: normalizeClinicalJointAxes(
            effective,
            "jointToQuaternion axes",
          ),
          frame,
        });
      },
      (refuse: () => never): IPreparedRigJoint["admitInto"] => refuse,
    );
  }
  const fallback: IPreparedRigJoint["admitInto"] = admitterOf(
    undefined,
    undefined,
  );
  const admitters: (IPreparedRigJoint["admitInto"] | undefined)[] = [];
  if (axes !== NO_JOINT_AXES || restFrames !== undefined)
    for (const bone of BONE_NAMES) {
      const basis: IAutoMovieJointAxes | undefined = axes[bone];
      const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
      if (basis !== undefined || frame !== undefined)
        admitters[BONE_INDEX[bone]] = admitterOf(basis, frame);
    }

  const demand: boolean[] = [];
  for (const bone of requested ?? []) demand[BONE_INDEX[bone]] = true;

  // Reserve a bone's row before its children, and drop a row that neither
  // outputs nor parents a kept one.
  const nodes: IPoseFrameNode[] = [];
  const bones: number[] = [];
  const outputs: number[] = [];
  let nextOutput: number = 0;
  function visit(bone: IAutoMovieBone, parent: number): void {
    const place: number = nodes.length;
    const index: number = BONE_INDEX[bone.bone];
    const output: number =
      requested === undefined || demand[index] === true
        ? indexed
          ? index
          : nextOutput++
        : -1;
    // Reserve the parent index without reading an unused branch's rest
    // transform. A descendant output keeps that slot on the way back.
    ++nodes.length;
    bones.push(index);
    outputs.push(output);
    for (const child of topology.children[index] ?? []) visit(child, place);
    if (output < 0 && nodes.length === place + 1) {
      nodes.pop();
      bones.pop();
      outputs.pop();
    } else {
      nodes[place] = {
        name: bone.bone,
        parent,
        span: nodes.length - place,
        translation: bone.rest.translation,
        rotation: bone.rest.rotation,
      };
    }
  }
  for (const root of topology.roots) visit(root, -1);

  const tables: IPoseCompositionTables = preparePoseFrameTables(nodes);
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(tables);
  const baseline: Float64Array = createIdentityArticulations(tables.count);
  const articulations: Float64Array = new Float64Array(4 * tables.count);
  const offsets: Int32Array = new Int32Array(BONE_COUNT).fill(-1);
  for (let row: number = 0; row < tables.count; ++row)
    offsets[bones[row]!] = 4 * row;
  const work: IPoseFrames = createPoseFrames(tables.count);
  const rest: IAutoMovieQuaternion = identity();
  return (pose: IAutoMoviePose): IAutoMovieResolvedBone[] => {
    articulations.set(baseline);
    for (let i: number = 0; i < pose.joints.length; ++i) {
      const joint: IAutoMoviePose["joints"][number] = pose.joints[i]!;
      const index: number = BONE_INDEX[joint.bone];
      (admitters[index] ?? fallback)(
        articulations,
        offsets[index] ?? -1,
        joint.flexion,
        joint.abduction,
        joint.twist,
      );
    }
    const { local, rotation, position }: IPoseFrames = compose(
      articulations,
      pose.root?.rotation ?? rest,
      pose.root?.translation ?? ZERO,
      work,
    );
    const resolved: IAutoMovieResolvedBone[] = [];
    for (let row: number = 0; row < tables.count; ++row) {
      const output: number = outputs[row]!;
      if (output < 0) continue;
      const q: number = 4 * row;
      const v: number = 3 * row;
      resolved[output] = {
        bone: tables.names[row]!,
        localRotation: {
          x: local[q]!,
          y: local[q + 1]!,
          z: local[q + 2]!,
          w: local[q + 3]!,
        },
        worldPosition: {
          x: position[v]!,
          y: position[v + 1]!,
          z: position[v + 2]!,
        },
        worldRotation: {
          x: rotation[q]!,
          y: rotation[q + 1]!,
          z: rotation[q + 2]!,
          w: rotation[q + 3]!,
        },
      };
    }
    return resolved;
  };
}
