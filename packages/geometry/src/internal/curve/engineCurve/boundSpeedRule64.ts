import { roundingBound } from "../../scalar-arithmetic/roundingBound";
import { changeSpeedSquare64 } from "./changeSpeedSquare64";

/**
 * Bound the error of eight Gauss-Legendre nodes on the length of `q0 + q1 z + q2 z^2` over `z` from
 * -1 to 1, or return Infinity where the wanted ellipse may hold a zero of its square.
 *
 * Where the square stays within its middle value on the Bernstein ellipse of parameter r, the root
 * is analytic there and at most the square root of 2 of its middle value. Its Chebyshev coefficient
 * of degree k is then at most 2 sqrt(2) r^-k times that value. The rule is exact through degree 15
 * and by symmetry for odd degrees, and misses any other polynomial of this basis by less than 2.01.
 * For r of 2 or more the sum stays below 8 r^-16 times the middle value and half the width.
 *
 * A factor that is linear in `z` keeps its sign from -1 to 1. On the ellipse it is at most `level`
 * plus `slope` times the half axis, which multiplies the bound.
 *
 * @param n0 Length of `q0`, as `n1` and `n2` are those of `q1` and `q2`. Each `qij` is the product
 *   of two of them.
 * @param width Width of the part in the parameter of the integral.
 * @param target Bound that is wanted. It chooses the ellipse that is tried.
 * @param level Size of the linear factor in the middle.
 * @param slope Size of the change of that factor from the middle to an end.
 */
export function boundSpeedRule64(
  n0: number,
  n1: number,
  n2: number,
  q00: number,
  q01: number,
  q02: number,
  q11: number,
  q12: number,
  q22: number,
  width: number,
  target: number,
  level: number = 1,
  slope: number = 0,
): number {
  if (q00 === 0) return Infinity;
  const scale: number = 4 * n0 * width;
  const wanted: number = Math.max(
    2,
    Math.sqrt(Math.sqrt(Math.sqrt(Math.sqrt((scale * (level + 2 * slope)) / target)))),
  );
  const radius: number = (wanted + 1 / wanted) / 2;
  const majorant: number = n0 + radius * (n1 + radius * n2);
  const change: number =
    changeSpeedSquare64(radius, q01, q02, q11, q12, q22) +
    roundingBound(32, majorant * majorant);
  if (change > 0.98 * q00) return Infinity;
  // A radius s times larger changes the square by at most s^4 times as much.
  const larger: number =
    radius * Math.sqrt(Math.sqrt((0.98 * q00) / change));
  const inverse: number = 1 / (larger + Math.sqrt(larger * larger - 1));
  const inverse2: number = inverse * inverse;
  const inverse4: number = inverse2 * inverse2;
  const inverse8: number = inverse4 * inverse4;
  return scale * (level + slope * larger) * inverse8 * inverse8;
}
