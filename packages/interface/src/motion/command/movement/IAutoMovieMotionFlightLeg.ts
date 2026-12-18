import type { IAutoMovieMotionFlightLegClimb } from "./IAutoMovieMotionFlightLegClimb";
import type { IAutoMovieMotionFlightLegFlare } from "./IAutoMovieMotionFlightLegFlare";
import type { IAutoMovieMotionFlightLegLoop } from "./IAutoMovieMotionFlightLegLoop";
import type { IAutoMovieMotionFlightLegRoll } from "./IAutoMovieMotionFlightLegRoll";
import type { IAutoMovieMotionFlightLegTakeoff } from "./IAutoMovieMotionFlightLegTakeoff";
import type { IAutoMovieMotionFlightLegTurn } from "./IAutoMovieMotionFlightLegTurn";

/** One manoeuvre of a winged flight. */
export type IAutoMovieMotionFlightLeg =
  | IAutoMovieMotionFlightLegClimb
  | IAutoMovieMotionFlightLegFlare
  | IAutoMovieMotionFlightLegLoop
  | IAutoMovieMotionFlightLegRoll
  | IAutoMovieMotionFlightLegTakeoff
  | IAutoMovieMotionFlightLegTurn;
