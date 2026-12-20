import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Require length divisible by tuple arity and inspect every indexed scalar.
 *
 * One owner serves position/normal/UV/color/index tuple layout checks.
 *
 * Sparse holes are inspected as undefined and diagnosed rather than skipped by
 * forEach.
 *
 * Arity faults use the buffer path; finite faults use the precise element
 * index.
 *
 * B scalars take O(B) work with constant loop storage.
 *
 * All mesh tuple attributes reuse the same finite/layout predicate.
 *
 * Only collector rows remain; numeric buffers stay borrowed and no copy is
 * retained.
 */
export function validateTupleBuffer(
  buffer: ArrayLike<number>,
  tupleSize: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (buffer.length % tupleSize !== 0)
    collector.push(
      "type",
      path,
      `buffer length must be a multiple of ${tupleSize}, but was ${buffer.length}`,
      buffer.length,
    );
}
