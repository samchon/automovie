/**
 * Nested neighbourhoods of a region's members on the rest shape.
 *
 * The nodes stand in preorder, so walking them backwards meets both halves of a
 * node before the node.
 */
export interface IRegionClusters {
  /** The leaf of each member, at the member's place in its list. */
  readonly leafOf: Int32Array;

  /** The first half of each node, the node after it, or -1 at a leaf. */
  readonly left: Int32Array;

  /** The second half of each node, or -1 at a leaf. */
  readonly right: Int32Array;
}
