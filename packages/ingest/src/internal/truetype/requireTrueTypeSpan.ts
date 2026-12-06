import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/**
 * Refuse unless `[offset, offset + size)` lies inside the bytes; the message
 * names `what` and the bytes.
 */
export function requireTrueTypeSpan(source: ITrueTypeBytes, offset: number, size: number, what: string): void {
  if (
    !Number.isSafeInteger(offset) ||
    !Number.isSafeInteger(size) ||
    offset < 0 ||
    size < 0 ||
    offset + size > source.bytes.byteLength
  )
    throw new Error(
      `TrueType ${what} at byte ${offset} with length ${size} lies outside the ${source.bytes.byteLength} ${source.name} bytes`,
    );
}
