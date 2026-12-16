import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionBinding } from "./IAutoMovieMotionBinding";
import type { IAutoMovieMotionEmitOutput } from "./IAutoMovieMotionEmitOutput";
import type { IAutoMovieMotionOutput } from "./IAutoMovieMotionOutput";
import type { IAutoMovieMotionProgramError } from "./IAutoMovieMotionProgramError";

/** A program admitted without access to the live environment. */
export interface IAutoMovieMotionPlan {
  /**
   * Bind one environment and prepare selected results in their own scopes.
   *
   * Retain immutable timing and support inputs for the lifetime of any returned
   * reader. A new generation may reuse unchanged prepared data. Treat published
   * footfall and movement records as read-only, including their nested arrays.
   *
   * @param inputs Named values and handles for this binding.
   * @param onEvent Called once per reached event in execution order, even
   *   when selecting a scalar port. A later refusal leaves prior deliveries
   *   intact. The callback receives no receiver. A throw exits immediately
   *   without committing this binding. A successful nested bind retains its newer generation.
   * @returns The requested outputs, or program findings with any outputs
   *   completed before a binding or execution failure. A law can refuse a
   *   well-bound request. Its outcome remains available as data for later
   *   choices, and independent commands continue. Inspect the native result
   *   of each requested law even when binding succeeds. A native refusal
   *   prevents this binding from replacing previously accepted readers,
   *   even when a fallback returns a usable output.
   */
  bind(
    inputs: readonly IAutoMovieMotionBinding[],
    onEvent?: (event: IAutoMovieMotionEmitOutput) => void,
  ): IAutoMovieResult<readonly IAutoMovieMotionOutput[], IAutoMovieMotionProgramError, readonly IAutoMovieMotionOutput[] | null>;
}
