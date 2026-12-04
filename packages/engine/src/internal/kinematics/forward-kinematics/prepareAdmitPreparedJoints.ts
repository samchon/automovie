import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { prepareWriteArticulation } from "./prepareWriteArticulation";

/**
 * Admit joint records in authored order. The last record for a bone wins.
 *
 * Check every record and convert only rows in the closure when one is supplied.
 * Reset every slot to identity before each pose, even in a caller-owned buffer.
 */
export function prepareAdmitPreparedJoints(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
): (joints: readonly IAutoMovieJointPose[], into?: Float64Array) => Float64Array {
  const baseline: Float64Array = createIdentityArticulations(
    closure?.length ?? rig.tables.count,
  );
  const writes: (IPreparedRigJoint["write"] | undefined)[] = [];
  closure?.forEach((row: number, slot: number): void => {
    writes[row] = prepareWriteArticulation(slot);
  });
  return (
    joints: readonly IAutoMovieJointPose[],
    into?: Float64Array,
  ): Float64Array => {
    const rows: Float64Array = into ?? baseline.slice();
    if (into !== undefined) into.set(baseline);
    for (const joint of joints) {
      const prepared: IPreparedRigJoint =
        rig.joints[AutoMovieEngineBoneIndex[joint.bone]] ?? rig.unnamed;
      const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
      const write: IPreparedRigJoint["write"] | undefined =
        closure === undefined ? prepared.write : writes[prepared.row];
      if (write === undefined) prepared.check(flexion, abduction, twist);
      else write(rows, prepared.admit(flexion, abduction, twist));
    }
    return rows;
  };
}
