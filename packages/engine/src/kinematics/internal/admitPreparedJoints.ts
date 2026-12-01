import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { admitPreparedJoint } from "./admitPreparedJoint";
import { composePoseFrames } from "./composePoseFrames";
import { readJointConvention } from "./readJointConvention";
import { writeArticulation } from "./writeArticulation";

/*
 * Admit joint records in order and return each row's articulation, four numbers
 * a row; the last record of a bone wins.
 *
 * Every record is converted, one of an unreached bone too. A row no record
 * names keeps the baseline's articulation, the identity without one.
 */
export function admitPreparedJoints(
  rig: IPreparedSkeletonRig,
  joints: readonly IAutoMovieJointPose[],
  baseline?: Float64Array,
): Float64Array {
  const rows: Float64Array =
    baseline === undefined
      ? composePoseFrames.identities(rig.tables.count)
      : baseline.slice();
  for (const joint of joints)
    writeArticulation(
      rows,
      rig.rows[AutoMovieEngineBoneIndex[joint.bone]] ?? -1,
      admitPreparedJoint(
        readJointConvention(rig, joint.bone),
        joint.flexion,
        joint.abduction,
        joint.twist,
      ),
    );
  return rows;
}
