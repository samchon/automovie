import type { IAutoMovieMotionHumanHeldWorkDriven } from "./IAutoMovieMotionHumanHeldWorkDriven";
import type { IAutoMovieMotionHumanHeldWorkPlaced } from "./IAutoMovieMotionHumanHeldWorkPlaced";
import type { IAutoMovieMotionHumanHeldWorkPushed } from "./IAutoMovieMotionHumanHeldWorkPushed";
import type { IAutoMovieMotionHumanHeldWorkTaken } from "./IAutoMovieMotionHumanHeldWorkTaken";

/**
 * A held work by its tagged movement.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanHeldWorkWork =
  | IAutoMovieMotionHumanHeldWorkDriven
  | IAutoMovieMotionHumanHeldWorkPlaced
  | IAutoMovieMotionHumanHeldWorkTaken
  | IAutoMovieMotionHumanHeldWorkPushed;
