/**
 * Visit the three directed edges of each face in winding order.
 *
 * @param indices Three vertex indices per triangle.
 * @param visit Receives both ends and the opposite corner.
 */
export function visitHumanRimEdges(
  indices: ArrayLike<number>,
  visit: (from: number, to: number, opposite: number) => void,
): void {
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = indices[t]!;
    const b: number = indices[t + 1]!;
    const c: number = indices[t + 2]!;
    visit(a, b, c);
    visit(b, c, a);
    visit(c, a, b);
  }
}
