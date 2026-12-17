import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Admit and bind a standing entry. */
export interface IAutoMovieMotionHumanPartStandingEntry {
  /** Native operation selected by the declaration. */
  readonly type: "standingEntry";

  /** Live inputs read when this operation is reached. */
  readonly props: IAutoMovieMotionHumanBase.IEntry;
}
