import { writeQuadraticRoots } from "./writeQuadraticRoots";

const ROOTS = new Float64Array(2);

/**
 * The real roots of `a t^2 + b t + c`, by the cancellation-free formula with
 * exact power-of-two coefficient scaling and compensated discriminant, each
 * distinct root once.
 *
 * Ported from Jolt Physics 879106b `Jolt/Math/FindRoot.h` `FindRoot` (MIT),
 * after Numerical Recipes in C §5.6: `q = -(b + sgn(b) sqrt(D)) / 2` gives the
 * roots `q / a` and `c / q` without subtracting nearly equal numbers. A zero
 * discriminant yields the double root `-b / (2a)` once, as `FindRoot` returns
 * one root where `q` vanishes. A constant polynomial has no isolated root.
 *
 * Rescaling `(a, b, c)` by an exact power of two prevents intermediate
 * overflow (`× 2^+600`) and underflow (`× 2^-600`), while exact TwoProduct /
 * `binary64SumProductsSign` resolves discriminants within 1 ULP of a double root.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the roots without
 * cancellation
 */
export function quadraticRoots(a: number, b: number, c: number): number[] {
  const count = writeQuadraticRoots(a, b, c, ROOTS);
  return count === 2 ? [ROOTS[0]!, ROOTS[1]!] : count === 1 ? [ROOTS[0]!] : [];
}
