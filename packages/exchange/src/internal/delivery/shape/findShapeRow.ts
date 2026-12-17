/** Locate one supported master vertex without densifying the target. */
export function findShapeRow(indices: Uint32Array, vertex: number): number {
  let left: number = 0;
  let right: number = indices.length;
  while (left < right) {
    const middle: number = Math.floor((left + right) / 2);
    const value: number = indices[middle]!;
    if (value === vertex) return middle;
    if (value < vertex) left = middle + 1;
    else right = middle;
  }
  return -1;
}
