import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

/** A space whose part uses have their seeds, draws and values. */
export interface IBoundPartSpace {
  /** The space. Copies of one declared space stay one object. */
  readonly space: IAutoMoviePartSpace;

  /**
   * Whether an occurrence has values of its own, so that the compiled model of its reference does
   * not serve it. The path starts with the path of the placement or opening, joined by slashes.
   */
  readonly isOverridden: (occurrence: readonly string[]) => boolean;

  /** What is wrong with the uses, at their place in the space. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];

  /** What was assumed for them. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
