/**
 * Find the number that stands for the group of a member, and shorten the way to it.
 *
 * @param parent One entry for each member. The number of a group is its own parent.
 */
export function findGroup(parent: Int32Array, member: number): number {
  let root: number = member;
  while (parent[root] !== root) root = parent[root]!;
  let at: number = member;
  while (parent[at] !== root) {
    const next: number = parent[at]!;
    parent[at] = root;
    at = next;
  }
  return root;
}
