import type { IAutoMovieMotionHumanHeldWorkDriven } from "./IAutoMovieMotionHumanHeldWorkDriven";
import type { IAutoMovieMotionHumanHeldWorkPlaced } from "./IAutoMovieMotionHumanHeldWorkPlaced";
import type { IAutoMovieMotionHumanHeldWorkPushed } from "./IAutoMovieMotionHumanHeldWorkPushed";
import type { IAutoMovieMotionHumanHeldWorkTaken } from "./IAutoMovieMotionHumanHeldWorkTaken";

/** A held work by its tagged movement. */
export type IAutoMovieMotionHumanHeldWorkWork =
  | IAutoMovieMotionHumanHeldWorkDriven
  | IAutoMovieMotionHumanHeldWorkPlaced
  | IAutoMovieMotionHumanHeldWorkTaken
  | IAutoMovieMotionHumanHeldWorkPushed;
