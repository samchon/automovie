/**
 * The real roots of `a t^2 + b t + c`, by the cancellation-free formula,
 * each distinct root once.
 *
 * Ported from Jolt Physics 879106b `Jolt/Math/FindRoot.h` `FindRoot` (MIT),
 * after Numerical Recipes in C §5.6: `q = -(b + sgn(b) sqrt(D)) / 2` gives the
 * roots `q / a` and `c / q` without subtracting nearly equal numbers. A zero
 * discriminant yields the double root `-b / (2a)` once, as `FindRoot` returns
 * one root where `q` vanishes. A constant polynomial has no isolated root.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the roots without
 * cancellation
 */
export function quadraticRoots(a: number, b: number, c: number): number[] {
  if (a === 0) return b === 0 ? [] : [-c / b];
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  if (discriminant === 0) return [-b / (2 * a)];
  const q: number = -(b + (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
  return [q / a, c / q];
}
