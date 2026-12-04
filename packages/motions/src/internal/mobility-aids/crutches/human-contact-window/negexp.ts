/**
 * `fast_negexpf` (`common.h`): the source's approximation of `exp(-x)`.
 */
export function negexp(x: number): number {
  return 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
}
