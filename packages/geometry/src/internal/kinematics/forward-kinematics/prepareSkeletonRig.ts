import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";

type IPoseFrameNode = AutoMovieGeometryKinematicsOperations.IPoseFrameNode;

type IPreparedRigJoint = AutoMovieGeometryKinematicsOperations.IPreparedRigJoint;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { copyJointAxes } from "./copyJointAxes";
import { copyRestFrame } from "./copyRestFrame";
import { definedConventionBones } from "./definedConventionBones";

import { prepareJointConvention } from "./prepareJointConvention";
const preparePoseFrameTables = AutoMovieGeometryKinematicsOperations.preparePoseFrameTables;
import { prepareWriteArticulation } from "./prepareWriteArticulation";

const copyQuaternion = AutoMovieGeometryQuaternion.copy;
const BONE_COUNT = AutoMovieGeometrySkeletonBonesOperations.BONE_COUNT;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const BONE_NAMES = AutoMovieGeometrySkeletonBonesOperations.BONE_NAMES;
const copyVector3 = AutoMovieGeometryVector3.copy;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;
const skeletonJointAxes = AutoMovieGeometryKinematicsOperations.skeletonJointAxes;
type IPreparedJointConvention = AutoMovieGeometryKinematicsOperations.IPreparedJointConvention;
const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;

/**
 * Capture the skeleton and its joint conventions for repeated reads.
 *
 * Index frames in depth-first pre-order. Capture conventions even for bones
 * outside the reachable topology.
 */
export function prepareSkeletonRig(
  skeleton: IAutoMovieSkeleton,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
): IPreparedSkeletonRig {
  const fallbackAxes: IAutoMovieJointAxes = copyJointAxes(DEFAULT_JOINT_AXES);
  const fallback: IPreparedJointConvention = prepareJointConvention(
    fallbackAxes,
    undefined,
  );
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {};
  const conventions: (IPreparedJointConvention | undefined)[] = [];
  const given: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, jointAxes);
  for (const bone of definedConventionBones(given)) {
    const own: IAutoMovieJointAxes = copyJointAxes(given[bone]!);
    const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
    axes[bone] = own;
    conventions[BONE_INDEX[bone]] = prepareJointConvention(
      own,
      frame === undefined ? undefined : copyRestFrame(frame),
    );
  }
  if (restFrames !== undefined)
    for (const bone of definedConventionBones(restFrames)) {
      if (axes[bone] !== undefined) continue;
      axes[bone] = fallbackAxes;
      conventions[BONE_INDEX[bone]] = prepareJointConvention(
        fallbackAxes,
        copyRestFrame(restFrames[bone]!),
      );
    }

  // A bone, then its whole subtree, from the bone's row.
  function subtree(
    bone: IAutoMovieBone,
    parent: number,
    row: number,
  ): IPoseFrameNode[] {
    const below: IPoseFrameNode[] = [];
    for (const child of topology.children[
      BONE_INDEX[bone.bone]
    ] ?? [])
      below.push(...subtree(child, row, row + 1 + below.length));
    return [
      {
        name: bone.bone,
        parent,
        span: 1 + below.length,
        translation: copyVector3(bone.rest.translation),
        rotation: copyQuaternion(bone.rest.rotation),
      },
      ...below,
    ];
  }
  const nodes: IPoseFrameNode[] = [];
  for (const root of topology.roots)
    nodes.push(...subtree(root, -1, nodes.length));
  const bones: Int32Array = Int32Array.from(
    nodes,
    ({ name }: IPoseFrameNode): number =>
      BONE_INDEX[name],
  );
  const rows: Int32Array = new Int32Array(BONE_COUNT).fill(-1);
  bones.forEach((bone: number, row: number): void => {
    rows[bone] = row;
  });
  function jointOf(
    convention: IPreparedJointConvention,
    row: number,
  ): IPreparedRigJoint {
    const admitInto: IPreparedRigJoint["admitInto"] =
      prepareAdmitPreparedJointInto(convention);
    const scratch: Float64Array = new Float64Array(4);
    return {
      row,
      admit: (
        flexion: number | null,
        abduction: number | null,
        twist: number | null,
      ): IAutoMovieQuaternion => {
        admitInto(scratch, 0, flexion, abduction, twist);
        return {
          x: scratch[0]!,
          y: scratch[1]!,
          z: scratch[2]!,
          w: scratch[3]!,
        };
      },
      write: prepareWriteArticulation(row),
      admitInto,
    };
  }
  return {
    tables: preparePoseFrameTables(nodes),
    rows,
    bones,
    joints: BONE_NAMES.map(
      (_: AutoMovieHumanoidBone, bone: number): IPreparedRigJoint =>
        jointOf(conventions[bone] ?? fallback, rows[bone]!),
    ),
    unnamed: jointOf(fallback, -1),
    conventions,
    fallback,
    axes,
  };
}
