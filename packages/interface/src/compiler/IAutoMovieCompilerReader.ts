/**
 * Read an immutable product across edits and refused preparations.
 *
 * The compiler owns any sampling state. Each batch preserves the order,
 * values and refusals of the corresponding individual reads.
 */
export interface IAutoMovieCompilerReader<Request, Sample> {
  /** Evaluate on the family's clock. */
  read(request: Request): Sample;

  /** Share work across independent reads. */
  batch(requests: readonly Request[]): readonly Sample[];
}
