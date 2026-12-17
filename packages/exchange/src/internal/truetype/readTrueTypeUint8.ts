import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Unsigned 8-bit integer.
 */
export function readTrueTypeUint8(
  source: ITrueTypeBytes,
  offset: number,
  what: string,
): number {
  requireTrueTypeSpan(source, offset, 1, what);
  return source.view.getUint8(offset);
}
