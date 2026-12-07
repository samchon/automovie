import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareSamples } from "./prepareSamples";
import { reaches } from "./reaches";

/**
 * The evenly spaced shares of a blend between two postures a reading keeps
 * every arm within the audit's self-penetration allowance between
 * (`samples`): never fewer than `SCAN`.
 * Parameter body: The body's physical profile, whose rest segments and joints
 * give each joint's reach.
 * Returns: The reader of the count of intervals, at the blend's first posture
 * and its last.
 */
export function prepareFloorArmSampleCount(
  body: Pick<IAutoMovieMotionHumanBody, "profile">,
): (
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
) => number {
  return prepareSamples(reaches(body));
}
