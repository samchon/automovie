import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Tell a buffer that has not the `expected` length, with `message` and both lengths.
 */
export function validateBufferLength(
  buffer: ArrayLike<unknown>,
  expected: number,
  path: string,
  message: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (buffer.length !== expected)
    collector.push(
      "type",
      path,
      `${message}; expected length ${expected}, but was ${buffer.length}`,
      buffer.length,
    );
}
