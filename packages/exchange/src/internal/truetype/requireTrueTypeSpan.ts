import { ImportFault } from "../fault/ImportFault";
import { formatCount } from "../text/formatCount";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/**
 * Throws an {@link ImportFault} at the name of the bytes unless
 * `[offset, offset + size)` lies inside them.
 */
export function requireTrueTypeSpan(
  source: ITrueTypeBytes,
  offset: number,
  size: number,
  what: string,
): void {
  if (
    !Number.isSafeInteger(offset) ||
    !Number.isSafeInteger(size) ||
    offset < 0 ||
    size < 0 ||
    offset + size > source.bytes.byteLength
  )
    throw new ImportFault(
      source.name,
      `The ${what} at byte ${offset} with length ${size} lies outside the ${formatCount(source.bytes.byteLength, "byte")}.`,
    );
}
