import type { AutoMovieEasing } from "../../motion/profile/AutoMovieEasing";
import type { IAutoMovieCubicBezierControlPoints } from "../../motion/trajectory/IAutoMovieCubicBezierControlPoints";

/**
 * How a camera or its focus goes from one key to the next.
 *
 * A named curve, or the control points of a cubic curve whose four numbers all
 * lie in `[0, 1]`, so that nothing passes a key and comes back to it.
 */
export type IAutoMovieShotEasing =
  | Exclude<AutoMovieEasing, "cubicBezier">
  | Readonly<IAutoMovieCubicBezierControlPoints>;
