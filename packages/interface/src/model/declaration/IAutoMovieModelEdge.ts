/**
 * What takes the place of the sharp edges of a solid: an arc that touches both faces at an
 * edge, or the flat cut of a bevel.
 *
 * @example
 *   // A moulded housing with a bevel of 2 mm at each edge.
 *   const edge: IAutoMovieModelEdge = { radius: 0.002, segments: 1 };
 */
export interface IAutoMovieModelEdge {
  /**
   * How far from the edge the arc leaves each face, metres, which is its radius where the
   * faces stand square to each other.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Flat rows along the arc. One is a bevel. Absent, the fewest that stay within a
   * millimetre of the arc.
   *
   * @type uint32
   * @minimum 1
   */
  readonly segments?: number;
}
