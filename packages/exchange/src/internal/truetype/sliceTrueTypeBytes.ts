import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Borrow a declared child extent under the name of its source. Slicing before parsing
 * confines offsets relative to that child, including a subtable's own relative offsets.
 */
export function sliceTrueTypeBytes(
  source: ITrueTypeBytes,
  offset: number,
  size: number,
  what: string,
): ITrueTypeBytes {
  requireTrueTypeSpan(source, offset, size, what);
  return openTrueTypeBytes(
    source.bytes.subarray(offset, offset + size),
    source.name,
  );
}
