import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";

/**
 * Decode UTF-16BE code units, surrogate pairs included.
 */
export function utf16(
  reader: ITrueTypeBytes,
  at: number,
  length: number,
): string {
  const units: number[] = [];
  for (let unit: number = 0; unit + 1 < length; unit += 2)
    units.push(readTrueTypeUint16(reader, at + unit, "name string"));
  return String.fromCharCode(...units);
}
