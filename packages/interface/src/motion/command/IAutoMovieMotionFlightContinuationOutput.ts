import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionFlightContinuation } from "./IAutoMovieMotionFlightContinuation";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionProgramError } from "./IAutoMovieMotionProgramError";

/**
 * The requested flightContinuation result of one command.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightContinuationOutput {
  /** The result category. */
  readonly type: "flightContinuation";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** A miss succeeds with null. A refusal retains the original failing stage's findings. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionFlightContinuation | null,
    IAutoMovieCompilerLocated<IAutoMovieMotionProgramError>,
    null
  >;
}
