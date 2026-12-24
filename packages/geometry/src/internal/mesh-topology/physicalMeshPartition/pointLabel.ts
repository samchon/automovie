/** Name one vertex by its exact position, with one zero for both signs. */
export function pointLabel(
  positions: ArrayLike<number>,
  vertex: number,
): string {
  return `${positions[3 * vertex]! + 0},${positions[3 * vertex + 1]! + 0},${positions[3 * vertex + 2]! + 0}`;
}
