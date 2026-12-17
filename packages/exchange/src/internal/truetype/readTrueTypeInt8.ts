import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Signed 8-bit integer.
 */
export function readTrueTypeInt8(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): number {
  requireTrueTypeSpan(source, offset, 1, what);
  return source.view.getInt8(offset);
}
