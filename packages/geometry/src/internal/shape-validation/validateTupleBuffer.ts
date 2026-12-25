import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Tell a buffer whose length is no multiple of its tuple size. Its numbers are not
 * read.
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
