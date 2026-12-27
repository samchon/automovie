import { logBinary64 } from "./logBinary64";

/**
 * Evaluate `log(1 + x)` identically on every IEEE 754 binary64 host.
 *
 * Uses Kahan's identity `log(u) * (x / (u - 1))` with `u = 1 + x` so small
 * arguments retain full binary64 precision without calling host `Math.log1p`.
 *
 * @param x Real argument (`x > -1` yields finite values; `x === -1` yields `-Infinity`;
 *   `x < -1` yields `NaN`).
 * @returns `log(1 + x)`.
 */
export function log1pBinary64(x: number): number {
  const u: number = 1 + x;
  if (u === 1) return x;
  // Adding 1 to a huge argument can overflow binary64.
  if (u === Infinity) return Infinity;
  return logBinary64(u) * (x / (u - 1));
}
