import type { IAutoMovieMotionHumanSideRule } from "../../command/IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * The length for the side a rule picks, such as the approach of whichever hand
 * strains less.
 *
 * Give it the rule object of the `sided` operations it times, so that the phase
 * and the parts take the same side.
 *
 * @example
 *   // Reach as long as the acting hand's own travel takes.
 *   const approach: IAutoMovieMotionHumanPhasesSided = {
 *     type: "sided",
 *     by: rule,
 *     left: { type: "transport", reach: { type: "effector", limb: "leftArm", side: "left", target } },
 *     right: { type: "transport", reach: { type: "effector", limb: "rightArm", side: "right", target } },
 *   };
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesSided {
  /** The variant's tag. */
  type: "sided";

  /** What decides the acting side. */
  by: IAutoMovieMotionHumanSideRule;

  /** The length when the left side acts. */
  left: IAutoMovieMotionHumanPhases.Length;

  /** The length when the right side acts. */
  right: IAutoMovieMotionHumanPhases.Length;
}
