import type { Polynomial } from "./Polynomial";
import { multiply } from "./multiply";
import { subtract } from "./subtract";

/** Sylvester determinant of two homogeneous quadratics, coefficients in descending order. */
export function projectQuadratics(
  [p, q, r]: readonly [Polynomial, Polynomial, Polynomial],
  [a, b, c]: readonly [Polynomial, Polynomial, Polynomial],
): Polynomial {
  const ac = subtract(multiply(p, c), multiply(a, r));
  const ab = subtract(multiply(p, b), multiply(a, q));
  const bc = subtract(multiply(q, c), multiply(b, r));
  return subtract(multiply(ac, ac), multiply(ab, bc));
}
