import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/**
 * Tell whether a station weight row is representable.
 *
 * Detects overflow of the weight arithmetic, not invalid input.
 */
export function finiteWeights(row: readonly number[]): boolean {
  return !row.some(overflowsBinary64);
}
