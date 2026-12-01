import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";

/*
 * Prepare fixed raw trunk-bone demand for changing authored postures.
 * Parameter body: The unchanged canonical body.
 * Parameter requested: Actual names to snapshot; inspect goal-independent frames
 * or origins such as shoulder joint positions, rather than fitted limb
 * articulation.
 * Returns: Fresh demanded frames per actual posture, optionally borrowing
 * that synchronous query's exact FK workspace and admitting an explicit
 * current joint override as resolve does.
 */
export function prepareHumanTrunkResolve(
  body: IAutoMovieMotionHumanBody,
  requested: ReadonlySet<AutoMovieHumanoidBone>,
): (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  joints?: IAutoMovieMotionHumanPosture["joints"],
) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const read: IAutoMovieSkeletonPoseResolution.ITupleReader =
    body.poseResolution.prepareTuples(requested);
  return (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> => {
    const staged: IAutoMovieSkeletonPoseResolution.ITupleRead = read(joints);
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture({ ...posture, limbs: {} });
    return staged(
      {
        skeleton: body.skeleton.id,
        root: AutoMovieEngineTransform.of(turned.position, turned.rotation),
      },
      readHumanPoseResolution(resolution),
    );
  };
}
