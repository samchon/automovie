import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Signed 16-bit big-endian integer.
 */
export function readTrueTypeInt16(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): number {
  requireTrueTypeSpan(source, offset, 2, what);
  return source.view.getInt16(offset, false);
}
