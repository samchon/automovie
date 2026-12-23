import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Admit and bind a standing entry.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartStandingEntry {
  /** Native operation selected by the declaration. */
  readonly type: "standingEntry";

  /** Live inputs read when this operation is reached. */
  readonly props: IAutoMovieMotionHumanBase.IEntry;
}
