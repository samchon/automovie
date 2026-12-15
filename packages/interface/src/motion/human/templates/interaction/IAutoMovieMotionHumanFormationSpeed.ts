import type { IAutoMovieMotionHumanFormationCruiseSpeed } from "./IAutoMovieMotionHumanFormationCruiseSpeed";
import type { IAutoMovieMotionHumanFormationMarkedSpeed } from "./IAutoMovieMotionHumanFormationMarkedSpeed";

/** A path frame's speed, tagged: a cruising speed, or speed marks. */
export type IAutoMovieMotionHumanFormationSpeed =
  | IAutoMovieMotionHumanFormationCruiseSpeed
  | IAutoMovieMotionHumanFormationMarkedSpeed;
