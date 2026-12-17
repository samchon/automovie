import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";

/** Fit ordered support durations independent of the publication clock. */
export interface IAutoMovieMotionHumanPartStanceSupport {
  /** Native operation selected by the declaration. */
  readonly type: "stanceSupport";

  /** Live inputs read when this operation is reached. */
  readonly props: IAutoMovieMotionHumanBase.ISupportStances;

  /** Defaults to append only after the stance fits. */
  readonly defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
}
