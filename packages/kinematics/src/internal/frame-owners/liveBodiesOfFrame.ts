import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Numbers of the bodies whose pose a frame reads at `at` or later.
 *
 * A `held` frame frozen at or before `at` reads a past or starting snapshot and does not depend on
 * the body's movement over `[at, end]`.
 */
export function liveBodiesOfFrame(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  at: number,
): readonly number[] {
  if (frame.type === "derived") {
    if (frame.rule.type === "held" && seconds[frame.moment]! <= at) return [];
    return [
      ...frame.bodies,
      ...frame.of.flatMap((inner) => liveBodiesOfFrame(inner, seconds, at)),
    ];
  }
  return frame.body === -1 ? [] : [frame.body];
}
