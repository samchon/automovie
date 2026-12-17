import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Unsigned 32-bit big-endian integer.
 */
export function readTrueTypeUint32(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): number {
  requireTrueTypeSpan(source, offset, 4, what);
  return source.view.getUint32(offset, false);
}
