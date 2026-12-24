import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * List the bodies with which a frame moves, each as often as it is named.
 *
 * A frame that is held at another moment, or that the base alone places, moves with none.
 */
export function movingBodies(
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  if (frame.type !== "derived") return frame.body < 0 ? [] : [frame.body];
  if (frame.rule.type === "held" || frame.rule.type === "base") return [];
  return [...frame.bodies, ...frame.of.flatMap(movingBodies)];
}
