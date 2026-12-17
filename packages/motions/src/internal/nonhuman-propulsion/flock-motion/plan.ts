import { AutoMovieCoreMotionCrowd } from "@automovie/core";

import type { AutoMovieMotionFlock } from "../../../primitives/entity/animal/AutoMovieMotionFlock";

/**
 * Stage a flock, school or swarm for the specified film interval.
 *
 * Bind each animal to the corresponding plan in input order. The zone radii
 * select its group behaviour and the seed fixes heading variation.
 */
export function plan(
  props: AutoMovieCoreMotionCrowd.IFlock,
): AutoMovieMotionFlock.IResult {
  return AutoMovieCoreMotionCrowd.flock(props);
}
