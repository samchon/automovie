import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/**
 * The requested leggedFootfalls result of one command.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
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
