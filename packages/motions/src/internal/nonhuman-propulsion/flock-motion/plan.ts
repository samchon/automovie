import { AutoMovieEngineMotionCrowd } from "@automovie/engine";

import type { AutoMovieMotionFlock } from "../../../entity/AutoMovieMotionFlock";

/**
 * Stage a flock, school or swarm for the specified film interval.
 *
 * Bind each animal to the corresponding plan in input order. The zone radii
 * select its group behaviour and the seed fixes heading variation.
 */
export function plan(props: AutoMovieEngineMotionCrowd.IFlock): AutoMovieMotionFlock.IResult {
  return AutoMovieEngineMotionCrowd.flock(props);
}
