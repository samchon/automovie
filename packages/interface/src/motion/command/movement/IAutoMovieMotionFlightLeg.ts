import type { IAutoMovieMotionFlightLegClimb } from "./IAutoMovieMotionFlightLegClimb";
import type { IAutoMovieMotionFlightLegFlare } from "./IAutoMovieMotionFlightLegFlare";
import type { IAutoMovieMotionFlightLegLoop } from "./IAutoMovieMotionFlightLegLoop";
import type { IAutoMovieMotionFlightLegRoll } from "./IAutoMovieMotionFlightLegRoll";
import type { IAutoMovieMotionFlightLegTakeoff } from "./IAutoMovieMotionFlightLegTakeoff";
import type { IAutoMovieMotionFlightLegTurn } from "./IAutoMovieMotionFlightLegTurn";

/**
 * One manoeuvre of a winged flight.
 *
 * @todo Waits for the engine to move a root along a path, ballistically or
 *   under declared forces. Then that source of a root path replaces this
 *   course.
 */
export type IAutoMovieMotionFlightLeg =
  | IAutoMovieMotionFlightLegClimb
  | IAutoMovieMotionFlightLegFlare
  | IAutoMovieMotionFlightLegLoop
  | IAutoMovieMotionFlightLegRoll
  | IAutoMovieMotionFlightLegTakeoff
  | IAutoMovieMotionFlightLegTurn;
