import type { IAutoMovieMotionHumanSideRule } from "@automovie/interface";

/**
 * An action stated for each side, of which the compiler performs the one a
 * rule picks as the action is entered.
 *
 * @template Action The action stated for one side.
 */
export interface ISided<Action> {
  /** What decides the acting side. */
  by: IAutoMovieMotionHumanSideRule;

  /** The action when the left side acts. */
  left: Action;

  /** The action when the right side acts. */
  right: Action;
}
