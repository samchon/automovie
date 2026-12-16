import type { IAutoMovieMotionDefinition } from "./IAutoMovieMotionDefinition";
import type { IAutoMovieMotionArgument } from "./IAutoMovieMotionArgument";

/** Enter a new scope with explicit local bindings. */
export interface IAutoMovieMotionCall {
  /** The operation to lower. */
  readonly type: "call";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Called definition, which may be shared by several occurrences. */
  readonly definition: IAutoMovieMotionDefinition;

  /** Each callee parameter has exactly one binding. */
  readonly bindings: readonly IAutoMovieMotionArgument[];

  /**
   * Select one scalar by its index in the child's outputs. Absent requests the complete output list.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly port?: number;
}
