import type { IAutoMovieMotionHumanPhasesEffectorTravel } from "./IAutoMovieMotionHumanPhasesEffectorTravel";
import type { IAutoMovieMotionHumanPhasesFrameTravel } from "./IAutoMovieMotionHumanPhasesFrameTravel";

/**
 * A distance that the compiler measures on the performer being timed. State
 * metres instead only when the distance is the action's own choice and stays
 * the same for every body and placement.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanPhasesTravel =
  | IAutoMovieMotionHumanPhasesEffectorTravel
  | IAutoMovieMotionHumanPhasesFrameTravel;
