/**
 * Named world-XZ polyline and the width along it that is free to use, by
 * whatever travels there: a walker, a vehicle or a unit.
 *
 * @todo Waits for the compiler to read a scene's surroundings from one root
 *   that lists placed models and surfaces. Then that one root replaces this
 *   type.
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
   * Usable width in metres, centred on the polyline and strictly above zero.
   *
   * @exclusiveMinimum 0
   */
  width: number;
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
