/** A network curve, forward from its start node or reversed. */
export interface IAutoMovieSurfaceNetworkCurveEdge {
  /** Discriminator. */
  type: "curve";

  /** Name of the curve. */
  curve: string;

  /**
   * Whether the edge runs from the curve's end node to its start; omitted,
   * forward.
   */
  reverse?: boolean;
}
