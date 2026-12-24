import type { IAutoMovieMotionHumanFormationCruiseSpeed } from "./IAutoMovieMotionHumanFormationCruiseSpeed";
import type { IAutoMovieMotionHumanFormationMarkedSpeed } from "./IAutoMovieMotionHumanFormationMarkedSpeed";

/**
 * A path frame's speed, tagged: a cruising speed, or speed marks.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanFormationSpeed =
  | IAutoMovieMotionHumanFormationCruiseSpeed
  | IAutoMovieMotionHumanFormationMarkedSpeed;
