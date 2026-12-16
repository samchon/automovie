/**
 * Named world-XZ polyline whose declared width constrains formations and guides
 * compact route placement.
 */
export interface IAutoMovieWorldRoute {
  /** Stable route id. */
  id: string;

  /**
   * At least two finite ordered centerline points in world XZ coordinates.
   *
   * @minItems 2
   */
  waypoints: Array<IAutoMovieWorldRoute.IWaypoint>;

  /**
   * Finite maximum formation width in meters, strictly above zero.
   *
   * @exclusiveMinimum 0
   */
  allowedFormationWidth: number;
}

/** Named shapes of `IAutoMovieWorldRoute`. */
export namespace IAutoMovieWorldRoute {
  /** The `waypoints` of `IAutoMovieWorldRoute`. */
  export interface IWaypoint {
    /** World X in meters. */
    x: number;

    /** World Z in meters. */
    z: number;
  }
}
