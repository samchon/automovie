import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";

/**
 * Wrap a cycle position into `[0, 1)`.
 */
export function wrap01(x: number): number {
  return positiveModulo(x, 1);
}
