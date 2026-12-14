/** Whether two edges of a ring of `size` corners share a corner. */
export function neighbouringRingEdges(
  size: number,
  left: number,
  right: number,
): boolean {
  return (left + 1) % size === right || (right + 1) % size === left;
}
