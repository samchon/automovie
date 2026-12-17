/**
 * A collider's island, named by its first collider.
 */
export function rootPhysicalSettle(
  parent: readonly number[],
  index: number,
): number {
  let at: number = index;
  while (parent[at] !== at) at = parent[at]!;
  return at;
}
