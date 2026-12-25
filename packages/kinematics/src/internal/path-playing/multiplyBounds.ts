import type { Bounds } from "./Bounds";

/**
 * Greatest sizes of a product and of its derivatives, by the rule of Leibniz.
 *
 * It holds for every product whose size is at most that of both factors multiplied: numbers,
 * the dot and the cross of two vectors, and two quaternions.
 */
export function multiplyBounds(
  [a0, a1, a2, a3, a4]: Bounds,
  [b0, b1, b2, b3, b4]: Bounds,
): Bounds {
  return [
    a0 * b0,
    a1 * b0 + a0 * b1,
    a2 * b0 + 2 * a1 * b1 + a0 * b2,
    a3 * b0 + 3 * a2 * b1 + 3 * a1 * b2 + a0 * b3,
    a4 * b0 + 4 * a3 * b1 + 6 * a2 * b2 + 4 * a1 * b3 + a0 * b4,
  ];
}
