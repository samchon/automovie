import { quadraticRoots } from "./quadraticRoots";

/**
 * Balance finite derivative coefficients while solving, retaining tiny
 * nonzero curves; select roots strictly inside (0,1), with stable paired roots
 * avoiding subtraction cancellation.
 */
export function interiorQuadraticRoots(
  a: number,
  b: number,
  c: number,
): number[] {
  return quadraticRoots(a, b, c).filter(
    (root: number): boolean => root > 0 && root < 1,
  );
}
