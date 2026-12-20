import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionFlightReader } from "./IAutoMovieMotionFlightReader";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionProgramError } from "./IAutoMovieMotionProgramError";

/** The requested flightLaunch result of one command. */
export interface IAutoMovieMotionFlightLaunchOutput {
  /** The result category. */
  readonly type: "flightLaunch";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** The free flight or the physical findings that prevented its preparation. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionFlightReader,
    IAutoMovieCompilerLocated<IAutoMovieMotionProgramError>,
    null
  >;
}
