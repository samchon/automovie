/**
 * Choose the fixed mirror-pair accumulator slot for one canonical offset.
 */
export function foldSlot(
  neighbour: readonly [column: number, row: number, family: 0 | 2 | 1],
): number {
  if (neighbour[2] === 1) return neighbour[1] < 0 ? 2 : 3;
  const axis: number = neighbour[0] === 0 ? 1 : 0;
  return neighbour[2] === 0 ? axis : 4 + axis;
}
