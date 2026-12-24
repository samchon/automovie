import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";

type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
const createIdentityArticulations = SharedKinematics.createIdentityArticulations;

const BONE_COUNT = AutoMovieGeometrySkeletonBonesOperations.BONE_COUNT;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Admit joint records in authored order. The last record for a bone wins.
 *
 * Convert only rows in the closure when one is supplied.
 * Reset every slot to identity before each pose, even in a caller-owned buffer.
 */
export function prepareAdmitPreparedJoints(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
): (joints: readonly IAutoMovieJointPose[], into?: Float64Array) => Float64Array {
  const baseline: Float64Array = createIdentityArticulations(
    closure?.length ?? rig.tables.count,
  );
  const rigJoints: readonly IPreparedRigJoint[] = rig.joints;
  const boneOffsets: Int32Array = new Int32Array(BONE_COUNT).fill(-1);
  if (closure === undefined) {
    for (let bone: number = 0; bone < rigJoints.length; ++bone) {
      const row: number = rigJoints[bone]!.row;
      if (row >= 0) boneOffsets[bone] = 4 * row;
    }
  } else {
    const rowOffsets: Int32Array = new Int32Array(rig.tables.count).fill(-1);
    for (let slot: number = 0; slot < closure.length; ++slot)
      rowOffsets[closure[slot]!] = 4 * slot;
    for (let bone: number = 0; bone < rigJoints.length; ++bone) {
      const row: number = rigJoints[bone]!.row;
      if (row >= 0) boneOffsets[bone] = rowOffsets[row]!;
    }
  }
  return (
    joints: readonly IAutoMovieJointPose[],
    into?: Float64Array,
  ): Float64Array => {
    const rows: Float64Array = into ?? baseline.slice();
    if (into !== undefined) into.set(baseline);
    for (let i: number = 0; i < joints.length; ++i) {
      const joint: IAutoMovieJointPose = joints[i]!;
      const bone: number = BONE_INDEX[joint.bone];
      const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
      const at: number = boneOffsets[bone] ?? -1;
      if (at >= 0)
        rigJoints[bone]!.admitInto(rows, at, flexion, abduction, twist);
    }
    return rows;
  };
}
