import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

/** What one compilation gives, beside its findings. */
export interface IPlaceReading {
  /** The session that answers every further question about the place. */
  readonly compiler: AutoMovieCompiler;

  /** What stands, also after a fault, or `null` where nothing does. */
  readonly environment: IAutoMovieCompiledEnvironment | null;

  /** Findings of severity `error`, in their order. */
  readonly errors: readonly IAutoMovieCompilerFinding[];

  /** Findings of severity `warning`, in their order. */
  readonly warnings: readonly IAutoMovieCompilerFinding[];
}
