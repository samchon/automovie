import type { IAutoMovieMotion, IAutoMoviePose } from "@automovie/interface";

import { prepareReadMotion } from "../../clip/prepareReadMotion";
import { prepareInterpolatePose } from "./prepareInterpolatePose";
import { preparePoseAtKey } from "./preparePoseAtKey";

/**
 * Prepare the clinical pose of admitted motion by clip-local seconds. This
 * uses the full sample's skeleton, joint order, easing and neutral values.
 * Samples at keys borrow the key's joints and root.
 */
export function prepareSamplePose(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMoviePose {
  return prepareReadMotion(
    motion,
    preparePoseAtKey(motion),
    prepareInterpolatePose(motion.skeleton),
    "snapshot",
  );
}
