import type { IAutoMoviePopulationDressing } from "./IAutoMoviePopulationDressing";

/**
 * Members in rows and columns, and in layers where there is more than one: a rank
 * and file, the tiers of a stand, a wall of bricks or, within an outline, an
 * orchard of any plan and a wedge of riders.
 *
 * Columns are centred on the anchor, rows go on along +Z and layers along +Y.
 */
export interface IAutoMoviePopulationLayoutGrid {
  /** The members stand in rows and columns. */
  kind: "grid";

  /**
   * Rows along the Z axis of the frame.
   *
   * @minimum 1
   * @multipleOf 1
   */
  rows: number;

  /**
   * Columns along the X axis of the frame.
   *
   * @minimum 1
   * @multipleOf 1
   */
  columns: number;

  /**
   * Layers along the Y axis of the frame; 1 when absent.
   *
   * @minimum 1
   * @multipleOf 1
   */
  layers?: number;

  /** Distance between neighbours along each axis, metres. */
  spacing: IAutoMoviePopulationLayoutGrid.ISpacing;

  /**
   * What each layer fills first: `rows` fills one row before the next, `columns`
   * one column before the next. `rows` when absent.
   */
  order?: "rows" | "columns";

  /**
   * How far each row stands beside and above the one before it: a slanted lattice
   * or the rise of a stand. Neither when absent.
   */
  rowShift?: IAutoMoviePopulationLayoutGrid.IShift;

  /**
   * How far every second row stands beside its own place, metres along X, as half
   * a brick or half a gap between seats; 0 when absent.
   */
  stagger?: number;

  /**
   * Corners of a polygon in the frame of the population, in order. Only the
   * places within it or on its border are filled, and there are no others. All
   * when absent.
   *
   * @minItems 3
   */
  outline?: readonly IAutoMoviePopulationLayoutGrid.ICorner[];

  /** How far a member may stand off its place; exact places when absent. */
  dressing?: IAutoMoviePopulationDressing;
}

/** Named shapes of `IAutoMoviePopulationLayoutGrid`. */
export namespace IAutoMoviePopulationLayoutGrid {
  /** The `rowShift` of `IAutoMoviePopulationLayoutGrid`. */
  export interface IShift {
    /** Metres along the X axis of the frame; 0 when absent. */
    x?: number;

    /** Metres along the Y axis of the frame; 0 when absent. */
    y?: number;
  }

  /** A corner in plan. */
  export interface ICorner {
    /** Metres along the X axis of the frame. */
    x: number;

    /** Metres along the Z axis of the frame. */
    z: number;
  }

  /** The `spacing` of `IAutoMoviePopulationLayoutGrid`. */
  export interface ISpacing {
    /**
     * Between columns.
     *
     * @exclusiveMinimum 0
     */
    x: number;

    /**
     * Between layers. It is needed only where there is more than one, and 0 when
     * absent.
     */
    y?: number;

    /**
     * Between rows.
     *
     * @exclusiveMinimum 0
     */
    z: number;
  }
}
