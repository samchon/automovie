import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMoviePerformanceReader } from "../IAutoMoviePerformanceReader";
import type { IAutoMovieMotionBinding } from "./IAutoMovieMotionBinding";
import type { IAutoMovieMotionEmitOutput } from "./IAutoMovieMotionEmitOutput";
import type { IAutoMovieMotionOutput } from "./IAutoMovieMotionOutput";
import type { IAutoMovieMotionProgramError } from "./IAutoMovieMotionProgramError";

/** A program admitted without access to the live environment. */
export interface IAutoMovieMotionPlan {
  /**
   * Bind one environment and prepare selected results in their own scopes.
   *
   * The compiler snapshots binding data and retains its program source.
   * Rebinding, including a refusal, never changes an earlier reader.
   * Resolve all declared outputs and mandatory effects in authored order.
   * Each result locates its warnings, errors and nested solver findings
   * at this invocation, including outputs recovered from a previous solve.
   *
   * @param inputs Named values and references for this placement.
   * @param options Select the placement context for performer and entity
   *   references. Without it only self-contained operations can bind.
   *   The observer runs once per reached event in execution order, even
   *   when selecting a scalar port. A later refusal leaves prior deliveries
   *   intact. The callback receives no receiver. A throw exits immediately
   *   without committing this binding. A successful nested bind remains valid.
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
    options?: IAutoMovieMotionPlan.IProps,
  ): IAutoMovieResult<
    readonly IAutoMovieMotionOutput[],
    IAutoMovieCompilerLocated<IAutoMovieMotionProgramError>,
    readonly IAutoMovieMotionOutput[] | null
  >;
}

export namespace IAutoMovieMotionPlan {
  /** Bind to a placement and optionally observe emitted events. */
  export interface IProps {
    readonly performance?: IAutoMoviePerformanceReader.ISource;
    readonly onEvent?: (event: IAutoMovieMotionEmitOutput) => void;
  }
}
