import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
} from "@automovie/interface";

/** Bound part-model root prepared for pure-geometry assembly. */
export interface IBoundPartTree {
  /** Bound root use with resolved seeds, draws, values and filtered active occurrences. */
  readonly root: IAutoMoviePartUse;

  /** Occurrence path keys where enclosing values, bindings, seeds or draws override defaults. */
  readonly overriddenPaths: ReadonlySet<string>;

  /** Deterministic findings collected during binding, seed and choice resolution. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];

  /** Non-blocking warnings collected during binding and draw admission. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
