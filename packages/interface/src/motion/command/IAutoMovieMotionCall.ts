import type { IAutoMovieCompilerUse } from "../../compiler";
import type { IAutoMovieMotionArgument } from "./IAutoMovieMotionArgument";
import type { IAutoMovieMotionDefinition } from "./IAutoMovieMotionDefinition";

/** Enter a new scope with explicit local bindings. */
export interface IAutoMovieMotionCall {
  /** The operation to lower. */
  readonly type: "call";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Called definition, which may be shared by several occurrences. */
  readonly definition: IAutoMovieCompilerUse<IAutoMovieMotionDefinition>;

  /** Each callee parameter has exactly one binding. */
  readonly bindings: readonly IAutoMovieMotionArgument[];

  /**
   * Select one scalar by its published command id. Omit for every output.
   */
  readonly port?: string;
}
