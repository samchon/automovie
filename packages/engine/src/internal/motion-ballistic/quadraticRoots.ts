/**
 * The real roots of `a t^2 + b t + c`, by the cancellation-free formula.
 */
export function quadraticRoots(a: number, b: number, c: number): number[] {
  if (a === 0) return b === 0 ? [] : [-c / b];
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  const q: number = -(b + (b >= 0 ? 1 : -1) * Math.sqrt(discriminant)) / 2;
  return q === 0 ? [0] : [q / a, c / q];
}
