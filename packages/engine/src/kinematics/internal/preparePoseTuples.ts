import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { admitPreparedAngles } from "./admitPreparedAngles";
import { admitPreparedJoint } from "./admitPreparedJoint";
import { composePoseFrames } from "./composePoseFrames";
import { indexResolvedBones } from "./indexResolvedBones";
import { preparePoseDemand } from "./preparePoseDemand";
import { readJointConvention } from "./readJointConvention";
import { readPreparedPoseBones } from "./readPreparedPoseBones";
import { writeArticulation } from "./writeArticulation";

/*
 * Fix the demanded bones, then stage each tuple table's values before its root
 * is constructed, then admit them in their order: a joint outside the demand's
 * ancestors is checked and not converted.
 */
export function preparePoseTuples(
  rig: IPreparedSkeletonRig,
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieSkeletonPoseResolution.ITupleReader {
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, requested);

  // Without names every joint is converted, an unreached one too.
  const ancestors: readonly number[] | undefined =
    requested === undefined
      ? undefined
      : (demand.closure ?? demand.rows);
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
    return (pose: Omit<IAutoMoviePose, "joints">): IAutoMovieResolvedBones => {
      const rows: Float64Array = composePoseFrames.identities(rig.tables.count);
      for (const joint of staged) {
        const convention: IPreparedJointConvention = readJointConvention(
          rig,
          joint.bone,
        );
        const row: number = rig.rows[AutoMovieEngineBoneIndex[joint.bone]] ?? -1;
        if (ancestors !== undefined && !ancestors.includes(row))
          admitPreparedAngles(
            convention,
            joint.flexion,
            joint.abduction,
            joint.twist,
          );
        else
          writeArticulation(
            rows,
            row,
            admitPreparedJoint(
              convention,
              joint.flexion,
              joint.abduction,
              joint.twist,
            ),
          );
      }
      return indexResolvedBones(
        readPreparedPoseBones(rig, demand, rows, pose.root),
      );
    };
  };
}
