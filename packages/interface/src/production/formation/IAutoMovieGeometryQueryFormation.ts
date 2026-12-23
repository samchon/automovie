/** The `query: "formation"` variant of `IAutoMovieGeometryQuery`. */
export interface IAutoMovieGeometryQueryFormation {
  /** Compact formation bounds, budget, representative and LOD query. */
  query: "formation";

  /** Formation id. */
  formation: string;

  /** Optional participating shot used for camera-distance LOD summary. */
  shot?: string;

  /** Optional shot-local sample time, zero by default. */
  time?: number;

  /**
   * Distance in metres that a member may stand above or below its ground.
   * Omitted, only the rounding of the member's own coordinates is excused.
   *
   * @minimum 0
   */
  tolerance?: number;
}
