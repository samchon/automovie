import { IAutoMovieMotion } from "@automovie/interface";
import type { IAutoMovieKeyframe } from "@automovie/interface";
import { BOUNDARY_EPSILON } from "./BOUNDARY_EPSILON";

/*
 * Hold rest before a late-starting composite, preventing clamp sampling from
 * extending its first pose across the lead-in. Step easing holds rest up to the
 * optional short linear boundary segment.
 *
 * A second rest frame keeps both ends of the long lead-in at null expression.
 * The final linear segment can begin pose and neutral-to-expression
 * interpolation up to one BOUNDARY_EPSILON before authored start; exact onset
 * is not guaranteed.
 */
export function padRestLeadIn(motion: IAutoMovieMotion): IAutoMovieMotion {
  const first: number = motion.keyframes[0]!.time;
  if (first <= 1e-9) return motion;
  function rest(
    time: number,
    easing: IAutoMovieKeyframe["easing"],
  ): IAutoMovieKeyframe {
    return {
      time,
      pose: { skeleton: motion.skeleton, root: null, joints: [] },
      expression: null,
      easing,
      bezier: null,
    };
  }
  return {
    ...motion,
    keyframes: [
      rest(0, "step"),
      ...(first > BOUNDARY_EPSILON
        ? [rest(first - BOUNDARY_EPSILON, "linear")]
        : []),
      ...motion.keyframes,
    ],
  };
}
