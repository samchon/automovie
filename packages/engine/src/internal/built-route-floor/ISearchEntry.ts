/**
 * One heap entry: a node and its travelled-plus-remaining estimate.
 */
export interface ISearchEntry {
  node: number;
  estimate: number;
}
