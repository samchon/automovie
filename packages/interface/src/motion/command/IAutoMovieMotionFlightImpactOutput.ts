import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionProgramError } from "./IAutoMovieMotionProgramError";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionFlightImpact } from "./IAutoMovieMotionFlightImpact";

/** The requested flightImpact result of one command. */
export interface IAutoMovieMotionFlightImpactOutput {
  /** The result category. */
  readonly type: "flightImpact";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** A miss succeeds with null. A refusal retains the original failing stage's findings. */
  readonly value: IAutoMovieResult<IAutoMovieMotionFlightImpact | null, IAutoMovieMotionProgramError, null>;
}
