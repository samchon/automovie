/*
 * Add `b` into `a` in place.
 */
export function add(a: number[], b: readonly number[]): void {
  for (let axis: number = 0; axis < 3; ++axis) a[axis]! += b[axis]!;
}
