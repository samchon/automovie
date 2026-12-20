import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** The requested leggedFootfalls result of one command. */
export interface IAutoMovieMotionLeggedFootfallsOutput {
  /** The result category. */
  readonly type: "leggedFootfalls";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionLegged.IPlan,
    IAutoMovieCompilerLocated<IAutoMovieMotionError>,
    null
  >;
}
