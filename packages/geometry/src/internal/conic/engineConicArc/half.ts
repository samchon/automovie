import { hypotBinary64 } from "../../binary64/binary64Operations";

/**
 * Solve the stable positive quadratic root for a ratio at most one.
 *
 * The root is the first-half native parameter.
 */
export function half(ratio: number, w: number): number {
  const q: number = w * (1 - ratio);
  const u: number = ratio / (q + hypotBinary64(q, Math.sqrt(ratio)));
  return u / (1 + u);
}
