/*
 * The root of an element's set, halving the path as it climbs.
 */
export function findDisjointSet(parent: number[], at: number): number {
  while (parent[at] !== at) {
    parent[at] = parent[parent[at]!]!;
    at = parent[at]!;
  }
  return at;
}
