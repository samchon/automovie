import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/** A whole place by its name. */
export interface IAutoMovieMotionHumanTargetGridNamed
  extends
    IAutoMovieMotionHumanTargetGrid.IWithoutGrid,
    IAutoMovieMotionHumanTargetGrid.IWithoutAdjustment,
    IAutoMovieMotionHumanTargetGrid.IWithoutExplicit {
  /** Discriminant of the whole-place name. */
  type: "named";

  /** The place's name. */
  name: IAutoMovieMotionHumanTarget.Name;
}
