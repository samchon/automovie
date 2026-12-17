import type { AutoMovieMotionCrab } from "../../../primitives/legged/invertebrate/AutoMovieMotionCrab";
import { metachronal } from "./metachronal";

/**
 * Time two alternating sets of four crab feet.
 *
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 * @see {@link metachronal} for reading the plan and placement requirements.
 * @see {@link https://polypedal.berkeley.edu/publications/013_Blickhan_LocomotionEnergeticsoftheGhostCrabII_JExpBiol_1987.pdf | Blickhan and Full, sideways crab gait discussion}
 */
export function alternatingTetrapod(
  props: AutoMovieMotionCrab.IAlternatingTetrapod,
): AutoMovieMotionCrab.IResult {
  return metachronal({ ...props, lag: 0.5, opposition: 0.5 });
}
