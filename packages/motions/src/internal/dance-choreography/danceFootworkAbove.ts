import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { DANCE_FOOTWORK_LEGS } from "./DANCE_FOOTWORK_LEGS";

/**
 * The joints above the hips: the legs are the feet's rows'.
 */
export function danceFootworkAbove(
  joints: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture["joints"] {
  return Object.fromEntries(
    Object.entries(joints).filter(
      ([bone]: [string, unknown]): boolean => !DANCE_FOOTWORK_LEGS.test(bone),
    ),
  );
}
