import { GAUSS_LEGENDRE_8_NODES } from "../numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";
import { CUBIC_OVAL_ROUNDING } from "./CUBIC_OVAL_ROUNDING";

/**
 * Approximate the perimeter of the affine cubic oval with eight-point
 * Gauss-Legendre quadrature. Negative diameters reject.
 */
export function measureCubicOvalPerimeter(
  diameterU: number,
  diameterV: number,
): number {
  if (![diameterU, diameterV].every((v: number): boolean => v >= 0))
    throw new Error("Nonnegative section diameters required");
  const a: number = diameterU / 2,
    b: number = diameterV / 2,
    k: number = CUBIC_OVAL_ROUNDING;
  // Mapping [-1,1] to [0,1] contributes 1/2; four symmetric quarters give the factor two.
  return (
    2 *
    GAUSS_LEGENDRE_8_NODES.reduce(
      (sum: number, x: number, i: number): number => {
        const t: number = (x + 1) / 2,
          s: number = 1 - t;
        const dx: number = 6 * s * t * (k * a - a) - 3 * t * t * k * a;
        const dy: number = 3 * s * s * k * b + 6 * s * t * (b - k * b);
        return sum + GAUSS_LEGENDRE_8_WEIGHTS[i]! * Math.hypot(dx, dy);
      },
      0,
    )
  );
}
