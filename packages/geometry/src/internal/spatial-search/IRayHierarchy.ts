/**
 * The flat median-split hierarchy and corner table that mesh ray queries read.
 *
 * Node 0 is the root when the mesh has a triangle. A leaf owns the traversal
 * positions `first` to `first + span`, and an interior node has span zero.
 */
export interface IRayHierarchy {
  /**
   * Six bounds per node: XYZ minimum, then XYZ maximum.
   */
  box: Float64Array;

  /**
   * Left child per node, or -1 for a leaf.
   */
  leftChild: Int32Array;

  /**
   * Right child per node, or -1 for a leaf.
   */
  rightChild: Int32Array;

  /**
   * First position in `order` of a leaf's triangles.
   */
  first: Int32Array;

  /**
   * Number of a leaf's triangles; zero for an interior node.
   */
  span: Int32Array;

  /**
   * Original triangle ordinal at each traversal position.
   */
  order: Int32Array;

  /**
   * XYZ triples in traversal order, or one per referenced vertex for a refit.
   */
  corner: Float64Array;

  /** For a refit, three vertex indices per original triangle in mesh order. */
  indices?: Uint32Array;
}
