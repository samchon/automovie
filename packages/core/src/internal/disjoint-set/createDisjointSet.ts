/*
 * A disjoint-set forest over `[0, size)`: each element's parent, where a root
 * is its own parent. The piece, fan and loop partitions each use one.
 */
export function createDisjointSet(size: number): number[] {
  return Array.from({ length: size }, (_: unknown, at: number): number => at);
}
