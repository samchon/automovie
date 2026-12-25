/**
 * Return the representative root of `at`'s disjoint set using path halving.
 *
 * Each step links a node to its grandparent (`parent[at] = parent[parent[at]]`), giving
 * amortized inverse-Ackermann lookup time for any finite index array `parent`.
 *
 * @reference Tarjan & van Leeuwen 1984, *Worst-Case Analysis of Set Union Algorithms*, J. ACM 31(2), pp. 245–281 (path halving)
 */
export function findDisjointSet(parent: number[], at: number): number {
  while (parent[at] !== at) {
    parent[at] = parent[parent[at]!]!;
    at = parent[at]!;
  }
  return at;
}
