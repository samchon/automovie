import { overflowsBinary64 } from "../../binary64/overflowsBinary64";

/**
 * Return the midpoint of two values.
 *
 * Halve the operands separately only when their sum overflows.
 */
export function midpoint(left: number, right: number): number {
  const sum = left + right;
  return overflowsBinary64(sum) ? left / 2 + right / 2 : sum / 2;
}
