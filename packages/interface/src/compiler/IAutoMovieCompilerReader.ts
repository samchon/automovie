/** A view of one immutable product. A refused preparation leaves it valid. */
export interface IAutoMovieCompilerReader<Request, Sample, Cursor = void> {
  /** Database revision whose tables this reader retains. */
  readonly revision: number;

  /** Evaluate on the family's clock. The caller owns the cursor. */
  read(request: Request, cursor: Cursor): Sample;

  /** Share common work while preserving each single read's result and order. */
  batch(requests: readonly Request[], cursor: Cursor): readonly Sample[];
}
