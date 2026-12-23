import type { IAutoMovieMotionHumanTarget } from "./IAutoMovieMotionHumanTarget";
import type { IAutoMovieMotionHumanTargetGrid } from "./IAutoMovieMotionHumanTargetGrid";

/**
 * A whole place by its name.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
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
