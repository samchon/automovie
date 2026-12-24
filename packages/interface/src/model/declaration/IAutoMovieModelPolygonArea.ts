/**
 * Area of a regular polygon in `m2`, as the opening of an eight-sided drum.
 *
 * A volume in `m3` divided by this area is the depth that holds the volume.
 */
export interface IAutoMovieModelPolygonArea<Dimension extends string = string> {
  readonly type: "polygon-area";

  /** Positive distance from the centre to a corner in metres. */
  readonly radius: Dimension;

  /**
   * Number of equal sides.
   *
   * @type uint32
   * @minimum 3
   */
  readonly sides: number;
}
