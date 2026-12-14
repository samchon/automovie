/*
 * Componentwise difference, dot product, cross product and unit vector.
 */
export function subtract(a: readonly number[], b: readonly number[]): number[] {
  return a.map((value: number, axis: number): number => value - b[axis]!);
}
