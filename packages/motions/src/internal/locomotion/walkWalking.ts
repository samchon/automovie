import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { WALK_ELBOW } from "./WALK_ELBOW";
import { WALK_ELBOW_SWING } from "./WALK_ELBOW_SWING";
import { WALK_LEAN } from "./WALK_LEAN";
import { WALK_LIFT } from "./WALK_LIFT";
import { WALK_SHOULDER } from "./WALK_SHOULDER";
import { walkLongestStep } from "./walkLongestStep";

/**
 * The walking gait of a Froude number: a step of `1.2 l Fr^0.25`, at most
 * `longestStep()` hip heights, 40 % of the stride in swing, a mid-swing lift
 * of `LIFT` hip heights, and arms swinging `SHOULDER` degrees about the
 * shoulder with the elbow bent `ELBOW` and swinging `ELBOW_SWING` about it.
 */
export function walkWalking(froude: number): IAutoMovieMotionHumanWalkGait {
  const longest: number = walkLongestStep();
  return {
    froude,
    step: (fr: number): number =>
      Math.min(longest, 1.2 * Math.sqrt(Math.sqrt(fr))),
    swing: 0.8,
    lift: WALK_LIFT,
    arms: {
      shoulder: WALK_SHOULDER,
      elbow: WALK_ELBOW,
      swing: WALK_ELBOW_SWING,
    },
    lean: WALK_LEAN,
  };
}
