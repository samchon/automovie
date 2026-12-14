import { GAUSS_LEGENDRE_8_NODES } from "../../numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../../numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";

/**
 * One eight-point Gauss-Legendre panel of actual native speed.
 */
export function panel(
  speed: (t: number) => number,
  a: number,
  b: number,
): number {
  const half: number = (b - a) / 2;
  const middle: number = (a + b) / 2;
  let sum: number = 0;
  for (let i: number = 0; i < GAUSS_LEGENDRE_8_NODES.length; i++)
    sum +=
      GAUSS_LEGENDRE_8_WEIGHTS[i]! *
      speed(middle + GAUSS_LEGENDRE_8_NODES[i]! * half);
  return half * sum;
}
