import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";

/**
 * A reader of the sample on one leaf at its segment's `u`, which lies at
 * `distance`.
 */
export interface ILeafSample {
  (u: number, distance: number): AutoMovieCoreMotionPath.ISample;
}
