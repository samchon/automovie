import { hypotBinary64 } from "../../binary64/binary64Operations";

/** Native speed, in source length per unit parameter. */
export function speed(a: number, b: number, r: number, t: number): number {
  const w: number = r / (1 - r);
  const s: number = 1 - t;
  const middle: number = 2 * w * t * s;
  const denominator: number = s * s + middle + t * t;
  const vx: number = ((2 * a * t * (s + w * t)) / denominator) / denominator;
  const vy: number = ((2 * b * s * (t + w * s)) / denominator) / denominator;
  return hypotBinary64(vx, vy);
}
