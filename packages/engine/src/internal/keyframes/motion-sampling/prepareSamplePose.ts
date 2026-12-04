import { IAutoMovieKeyframe, IAutoMovieMotion, IAutoMoviePose } from "@automovie/interface";
import { prepareInterpolatePose } from "./prepareInterpolatePose";
import { preparePoseAtKey } from "./preparePoseAtKey";
import { prepareReadMotion } from "./prepareReadMotion";

function preparePoseBetween(
  motion: IAutoMovieMotion,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
) => (u: number) => IAutoMoviePose {
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
  ): ((u: number) => IAutoMoviePose) =>
    prepareInterpolatePose(motion.skeleton, lo.pose, hi.pose);
}

/**
 * Prepare the clinical pose of admitted motion by clip-local seconds. This
 * uses the full sample's skeleton, joint order, easing and neutral values.
 * Endpoint pose wrappers borrow their key's joints and root.
 */
export function prepareSamplePose(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMoviePose {
  return prepareReadMotion(
    motion,
    preparePoseAtKey(motion),
    preparePoseBetween(motion),
  );
}
