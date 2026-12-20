/**
 * A view of one immutable product. A refused preparation leaves it valid.
 *
 * The caller owns mutable sampling state, as in ozz-animation 744eb9d99f60,
 * src/animation/runtime/sampling_job.cc lines 427–451.
 */
export interface IAutoMovieCompilerReader<Request, Sample, Cursor = undefined> {
  /** Database revision whose tables this reader retains. */
  readonly revision: number;

  /** Evaluate on the family's clock. The caller owns the cursor. */
  read(request: Request, ...cursor: [Cursor] extends [undefined] ? [] : [Cursor]): Sample;

  /** Share common work while preserving each single read's result and order. */
  batch(requests: readonly Request[], ...cursor: [Cursor] extends [undefined] ? [] : [Cursor]): readonly Sample[];
}
