import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieMotionCommand } from "./IAutoMovieMotionCommand";
import type { IAutoMovieMotionParameter } from "./IAutoMovieMotionParameter";

/** Named local inputs, ordered commands and selected results. */
export interface IAutoMovieMotionDefinition extends IAutoMovieCompilerNode {
  readonly type: "program";
  /** Optional display label, independent of declaration identity. */
  readonly name?: string;

  /** Local declarations. Entering a call creates a fresh scope. */
  readonly parameters: readonly IAutoMovieMotionParameter[];

  /** Stable local slots. A call or repeat introduces another occurrence. */
  readonly commands: readonly (IAutoMovieMotionCommand & IAutoMovieCompilerNode)[];

  /** Command ids in publication order. Empty requests only mandatory effects. */
  readonly outputs: readonly string[];
}
