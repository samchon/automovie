import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { createIdentityArticulations } from "./createIdentityArticulations";
import { preparePoseDemand } from "./preparePoseDemand";
import type { IPreparedPoseBoneReaders } from "./IPreparedPoseBoneReaders";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/**
 * Capture tuple articulations before the query supplies the root.
 *
 * Checks run in authored order, including for pruned joints. The first refusal
 * surfaces when the caller reads the captured pose.
 */
export function preparePoseTuples(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.ITupleReader {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const readers: IPreparedPoseBoneReaders =
    prepareReadPreparedPoseBones(rig, demand);
  const identities: Float64Array = createIdentityArticulations(
    rig.tables.count,
  );

  const needed: readonly boolean[] | undefined = demand.needed;
  return (
    joints: IAutoMovieSkeletonPoseResolution.IJoints,
  ): IAutoMovieSkeletonPoseResolution.ITupleRead => {
    const staged: IAutoMovieJointPose[] = [];
    for (const [bone, tuple] of Object.entries(joints))
      staged.push({
        bone: bone as AutoMovieHumanoidBone,
        flexion: tuple![0],
        abduction: tuple![1],
        twist: tuple![2],
      });
    const rows: Float64Array = identities.slice();
    try {
      for (const { bone, flexion, abduction, twist } of staged) {
        const joint: IPreparedRigJoint =
          rig.joints[AutoMovieEngineBoneIndex[bone]] ?? rig.unnamed;
        // Without names every joint is converted, an unreached one too.
        if (
          requested !== undefined &&
          (joint.row < 0 || (needed !== undefined && needed[joint.row] !== true))
        )
          joint.check(flexion, abduction, twist);
        else joint.write(rows, joint.admit(flexion, abduction, twist));
      }
    } catch (refusal: unknown) {
      // A joint's refusal is given where its pose is read.
      return (): never => {
        throw refusal;
      };
    }
    return (pose: Omit<IAutoMoviePose, "joints">): IAutoMovieResolvedBones =>
      readers.map(rows, pose.root);
  };
}
