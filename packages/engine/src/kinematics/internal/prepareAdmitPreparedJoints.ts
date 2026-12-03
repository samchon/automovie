import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";

/*
 * Prepare a rig for the admission of joint records
 * in order into each row's articulation, four numbers a row; the last record of
 * a bone wins.
 *
 * Check every record. For a partial demand, convert only the articulations its
 * ancestor closure uses. A row no record names stays at the identity.
 */
export function prepareAdmitPreparedJoints(
  rig: IPreparedSkeletonRig,
  needed?: readonly boolean[],
): (joints: readonly IAutoMovieJointPose[]) => Float64Array {
  const baseline: Float64Array = composePoseFrames.identities(rig.tables.count);
  return (joints: readonly IAutoMovieJointPose[]): Float64Array => {
    const rows: Float64Array = baseline.slice();
    for (const joint of joints) {
      const prepared: IPreparedSkeletonRig.IJoint =
        rig.joints[AutoMovieEngineBoneIndex[joint.bone]] ?? rig.unnamed;
      const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
      if (needed !== undefined && needed[prepared.row] !== true)
        prepared.check(flexion, abduction, twist);
      else prepared.write(rows, prepared.admit(flexion, abduction, twist));
    }
    return rows;
  };
}
