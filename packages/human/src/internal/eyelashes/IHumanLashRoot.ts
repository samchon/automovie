/**
 * One lash bound to the skin of its lid margin.
 *
 * The root lies on a skin triangle. The shaft keeps its place in that
 * triangle's frame: the direction of its first edge, the normal's cross product
 * with it, and the normal.
 */
export interface IHumanLashRoot {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** Index in the row, medial to lateral. */
  order: number;

  /** Body vertices of the triangle. */
  corners: readonly [number, number, number];

  /** Barycentric weights of `corners`. */
  weights: readonly [number, number, number];

  /**
   * Shaft length along its centreline, metres.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /** Points of the shaft from the root in the triangle's frame, three each, metres. */
  path: Float64Array;

  /**
   * Radius at the root, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;
}
