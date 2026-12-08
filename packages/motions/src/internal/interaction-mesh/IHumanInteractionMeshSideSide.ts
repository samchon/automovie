/**
 * A tetrahedron that records a side.
 */
export interface IHumanInteractionMeshSideSide {
  /**
   * The corners, in the mesh's positive orientation.
   */
  corners: readonly [number, number, number, number];

  /**
   * The largest double face area of the reference element, in square metres.
   */
  area: number;

  /**
   * The altitude below which the side's barrier acts, metres.
   */
  activation: number;
}
