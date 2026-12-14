/**
 * Optional injected parallel map over independent work items.
 *
 * The default synchronous fallback is `items.map(run)`. A host may execute
 * `run` out of order or concurrently, for example on Node `worker_threads`,
 * but must place each result at its input index, so one worker and N workers
 * reduce identically. `run` must stay a pure deterministic function of the
 * item: IEEE-754 operations in a fixed order, no wall clock, no randomness
 * and `powBinary64` (`AutoMovieCoreMath.pow`) instead of `Math.pow`, so every
 * worker computes bit-identical values.
 */
export interface IBatchMap {
  <T, U>(items: readonly T[], run: (item: T, index: number) => U): U[];
}
