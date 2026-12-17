import type { IAutoMovieMotionCommand } from "./IAutoMovieMotionCommand";
import type { IAutoMovieMotionParameter } from "./IAutoMovieMotionParameter";

/** Named local inputs, ordered commands and selected results. */
export interface IAutoMovieMotionDefinition {
  /** Display label. Reusing the same object shares its structural definition. */
  readonly name: string;

  /** Local declarations. Entering a call creates a fresh scope. */
  readonly parameters: readonly IAutoMovieMotionParameter[];

  /** Result slots in declaration order, starting at zero. */
  readonly commands: readonly IAutoMovieMotionCommand[];

  /** Requested command results in publication order. */
  readonly outputs: readonly number[];
}
