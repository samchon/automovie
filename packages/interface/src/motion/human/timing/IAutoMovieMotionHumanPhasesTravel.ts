import type { IAutoMovieMotionHumanPhasesEffectorTravel } from "./IAutoMovieMotionHumanPhasesEffectorTravel";
import type { IAutoMovieMotionHumanPhasesFrameTravel } from "./IAutoMovieMotionHumanPhasesFrameTravel";

/**
 * A distance that the compiler measures on the performer being timed. State
 * metres instead only when the distance is the action's own choice and stays
 * the same for every body and placement.
 */
export type IAutoMovieMotionHumanPhasesTravel =
  | IAutoMovieMotionHumanPhasesEffectorTravel
  | IAutoMovieMotionHumanPhasesFrameTravel;
