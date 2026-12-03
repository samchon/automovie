import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";

/*
 * Prepare a rig, and a baseline when given, for the admission of joint records
 * in order into each row's articulation, four numbers a row; the last record of
 * a bone wins.
 *
 * Every record is converted, one of an unreached bone too. A row no record
 * names keeps the baseline's articulation, the identity without one.
 */
export function prepareAdmitPreparedJoints(
  rig: IPreparedSkeletonRig,
  baseline: Float64Array = composePoseFrames.identities(rig.tables.count),
): (joints: readonly IAutoMovieJointPose[]) => Float64Array {
  return (joints: readonly IAutoMovieJointPose[]): Float64Array => {
    const rows: Float64Array = baseline.slice();
    for (const joint of joints) {
      const { admit, write }: IPreparedSkeletonRig.IJoint =
        rig.joints[AutoMovieEngineBoneIndex[joint.bone]] ?? rig.unnamed;
      write(rows, admit(joint.flexion, joint.abduction, joint.twist));
    }
    return rows;
  };
}
