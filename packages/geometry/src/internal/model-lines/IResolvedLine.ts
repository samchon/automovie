import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelSpanSample,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IResolvedLine {
  /** Requested guide violations in declaration order, including the tails. */
  readonly warnings?: readonly IAutoMovieCompilerRegistry.IRelative<"contact">[];
  readonly span: IAutoMovieModelSpanSample.ILine;

  /** Unit direction in which it leaves its first end. */
  readonly direction: IAutoMovieVector3;

  /** Corners of the drawn line with its tails: two of a straight one. */
  readonly points: readonly IAutoMovieVector3[];

  /** Rest mass chords with tails, when different from the drawn edges. */
  readonly bars?: readonly IAutoMovieVector3[];

  /** Where the width of a flat line lies, square to the line or not. */
  readonly across: IAutoMovieVector3 | null;
  readonly frames: ReadonlyMap<string, IAutoMovieTransform>;
}
