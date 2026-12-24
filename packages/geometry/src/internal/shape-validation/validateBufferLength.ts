import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Require exact scalar count against the supplied per-vertex cardinality.
 *
 * The attribute/skin owner supplies the semantic expected length/message.
 *
 * No truncation or padding makes a mismatched resident buffer valid.
 *
 * Mismatch diagnostics include actual and expected lengths at the buffer path.
 *
 * One length comparison plus failure text costs bounded work.
 *
 * Normal/UV/color/relief/skin fields share this cardinality check.
 *
 * Buffers remain borrowed and only caller-owned diagnostics escape.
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
