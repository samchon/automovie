import type { AutoMovieMotionCrab } from "../../../legged/AutoMovieMotionCrab";
import { metachronal } from "./metachronal";

/**
 * Time two alternating sets of four crab feet.
 *
 * Neighboring feet on each side and corresponding feet across the body
 * land half a stride apart. A duty of 0.5 switches support between the two
 * sets at each half-turn. A higher duty overlaps their support windows.
 * A lower duty leaves an unsupported interval between groups. The hind
 * left is the zero-phase foot.
 *
 * @param props The walking pairs, stance share and constant-frequency clock.
 * @returns The `stride` clock or the gait kernel's refusal and correction.
 * @throws {Error} If frequency is nonpositive or end does not follow start.
 * @see {@link metachronal} for reading the plan and placement requirements.
 * @see {@link https://polypedal.berkeley.edu/publications/013_Blickhan_LocomotionEnergeticsoftheGhostCrabII_JExpBiol_1987.pdf | Blickhan and Full, sideways crab gait discussion}
 */
export function alternatingTetrapod(props: AutoMovieMotionCrab.IAlternatingTetrapod): AutoMovieMotionCrab.IResult {
  return metachronal({ ...props, lag: 0.5, opposition: 0.5 });
}
