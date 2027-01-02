/**
 * Find the number that stands for the group of a member, and shorten the way to it.
 *
 * @param parent One entry for each member. The number of a group is its own parent.
 */
export function findGroup(parent: Int32Array, member: number): number {
  const first: number = parent[member]!;
  if (first === member) return member;
  let root: number = parent[first]!;
  if (root === first) return first;
  while (true) {
    const next: number = parent[root]!;
    if (next === root) break;
    root = next;
  }
  parent[member] = root;
  let at: number = first;
  while (true) {
    const next: number = parent[at]!;
    if (next === root) break;
    parent[at] = root;
    at = next;
  }
  return root;
}
