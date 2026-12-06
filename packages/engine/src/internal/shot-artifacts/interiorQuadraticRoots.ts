import { quadraticRoots } from "../motion-ballistic/quadraticRoots";

/**
 * Normalize finite derivative coefficients before solving, retaining tiny
 * nonzero curves; select roots strictly inside (0,1), with stable paired roots
 * avoiding subtraction cancellation.
 */
export function interiorQuadraticRoots(
  a: number,
  b: number,
  c: number,
): number[] {
  const scale: number = Math.max(Math.abs(a), Math.abs(b), Math.abs(c));
  if (scale === 0) return [];
  return quadraticRoots(a / scale, b / scale, c / scale).filter(
    (root: number): boolean => root > 0 && root < 1,
  );
}
