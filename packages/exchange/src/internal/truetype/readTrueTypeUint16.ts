import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Unsigned 16-bit big-endian integer.
 */
export function readTrueTypeUint16(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): number {
  requireTrueTypeSpan(source, offset, 2, what);
  return source.view.getUint16(offset, false);
}
