import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { composePoseFrames } from "./composePoseFrames";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/*
 * Fix the demanded bones, then admit each tuple table's values in their order,
 * every row complete but for the root, then read them under a root, where what
 * their admission refused is thrown: a joint outside the demand's ancestors is
 * checked and not converted.
 */
export function preparePoseTuples(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.ITupleReader {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);
  const readers: prepareReadPreparedPoseBones.IReaders =
    prepareReadPreparedPoseBones(rig, demand);
  const identities: Float64Array = composePoseFrames.identities(
    rig.tables.count,
  );

  // Without names every joint is converted, an unreached one too.
  const converted: boolean[] = new Array<boolean>(rig.tables.count).fill(false);
  for (const row of demand.closure ?? demand.rows) converted[row] = true;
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
        const joint: IPreparedSkeletonRig.IJoint =
          rig.joints[AutoMovieEngineBoneIndex[bone]] ?? rig.unnamed;
        if (requested !== undefined && converted[joint.row] !== true)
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
