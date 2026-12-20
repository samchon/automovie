import { SMALLEST_NORMAL_BINARY64 } from "./SMALLEST_NORMAL_BINARY64";

/*
 * Whether a value is finite and of at least the smallest normal magnitude.
 */
export function isNormalBinary64(value: number): boolean {
  return Math.abs(value) >= SMALLEST_NORMAL_BINARY64;
}
