/**
 * A metre grid an inspection picture draws on the stage floor, so actor marks,
 * camera positions and blocking read as metric numbers.
 *
 * The grid covers the floor rectangle from `min` to `max` in world metres at
 * height `y`, with a line at every whole multiple of `step` along x and along
 * z. The lines through the world origin are its axes. It is an inspection
 * picture's reference only and never part of a delivered frame.
 */
export interface IAutoMovieInspectionGrid {
  /** Corner of the rectangle with the smaller x and z, world metres. */
  min: IAutoMovieInspectionGrid.IFloorPoint;

  /** Corner of the rectangle with the larger x and z, world metres. */
  max: IAutoMovieInspectionGrid.IFloorPoint;

  /** World height of the floor the grid lies on, metres. */
  y: number;

  /**
   * Spacing of the lines, positive metres.
   *
   * @exclusiveMinimum 0
   */
  step: number;
}

/** Named shapes of `IAutoMovieInspectionGrid`. */
export namespace IAutoMovieInspectionGrid {
  /** A point on the floor plane, world metres. */
  export interface IFloorPoint {
    /** World x, metres. */
    x: number;

    /** World z, metres. */
    z: number;
  }
}
