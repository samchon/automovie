import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

/**
 * Outcome of checking one compiled filling against a part slot's capability and size demands.
 */
export interface ISlotCheckOutcome {
  readonly source: IAutoMovieGeometryPartCompiled;
  readonly compiled: IAutoMovieGeometryPartCompiled;
  readonly mountPort: IAutoMovieGeometryPartCompiled.IPort | undefined;
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
