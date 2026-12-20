import { findDisjointSet } from "./findDisjointSet";

/*
 * Merge the sets of two elements.
 */
export function joinDisjointSet(parent: number[], a: number, b: number): void {
  parent[findDisjointSet(parent, a)] = findDisjointSet(parent, b);
}
