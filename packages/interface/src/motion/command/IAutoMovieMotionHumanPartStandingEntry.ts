import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/** Admit and bind a standing entry with its timing findings. */
export interface IAutoMovieMotionHumanPartStandingEntry {
  /** Native operation selected by the declaration. */
  readonly type: "standingEntry";

  /** Live inputs read when this operation is reached. */
  readonly props: Omit<IAutoMovieMotionHumanBase.IEntered, "phases">;

  /** Clock findings attached before continuing into any later layers. */
  readonly timing?: { readonly warnings?: readonly IAutoMovieMotionError[] };
}
