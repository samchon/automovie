/** Collect faces with two or more corners at one welded position, in mesh order. */
export function collapsedTriangleOrdinals(
  indices: ArrayLike<number>,
  vertices: readonly number[],
): number[] {
  const degenerate: number[] = [];
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = vertices[indices[at]!]!;
    const b: number = vertices[indices[at + 1]!]!;
    const c: number = vertices[indices[at + 2]!]!;
    if (a === b || b === c || c === a) degenerate.push(at / 3);
  }
  return degenerate;
}
