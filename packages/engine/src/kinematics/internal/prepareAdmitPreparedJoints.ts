import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { prepareWriteArticulation } from "./prepareWriteArticulation";

/*
 * Prepare a rig for the admission of joint records
 * in order into each row's articulation, four numbers a row; the last record of
 * a bone wins.
 *
 * Check every record. For a partial demand, convert only the articulations its
 * ancestor closure uses, into consecutive slots. Reset every slot to identity
 * before each pose, including when writing into a caller-owned buffer.
 */
export function prepareAdmitPreparedJoints(
  rig: IPreparedSkeletonRig,
  closure?: readonly number[],
): (joints: readonly IAutoMovieJointPose[], into?: Float64Array) => Float64Array {
  const baseline: Float64Array = composePoseFrames.identities(
    closure?.length ?? rig.tables.count,
  );
  const writes: (IPreparedSkeletonRig.IJoint["write"] | undefined)[] = [];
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
      const prepared: IPreparedSkeletonRig.IJoint =
        rig.joints[AutoMovieEngineBoneIndex[joint.bone]] ?? rig.unnamed;
      const { flexion, abduction, twist }: IAutoMovieJointPose = joint;
      const write: IPreparedSkeletonRig.IJoint["write"] | undefined =
        closure === undefined ? prepared.write : writes[prepared.row];
      if (write === undefined) prepared.check(flexion, abduction, twist);
      else write(rows, prepared.admit(flexion, abduction, twist));
    }
    return rows;
  };
}
