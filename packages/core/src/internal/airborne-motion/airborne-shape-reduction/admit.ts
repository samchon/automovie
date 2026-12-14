/**
 * Refuse a tensor with no positive scale, before any rate or stencil
 * work reads it.
 */
export function admit(matrix: number[][]): void {
  let scale: number = Number.NEGATIVE_INFINITY;
  for (const row of matrix)
    for (const value of row) scale = Math.max(scale, Math.abs(value));
  if (scale <= 0) throw new Error("Invalid aggregate inertia tensor");
}
