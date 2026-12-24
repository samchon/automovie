import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";

/*
 * Whether a value is finite and of at least the smallest normal magnitude.
 */
export function isNormalBinary64(value: number): boolean {
  return Math.abs(value) >= MINIMUM_NORMAL_BINARY64;
}
