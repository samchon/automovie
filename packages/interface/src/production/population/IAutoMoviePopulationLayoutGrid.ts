import type { IAutoMoviePopulationDressing } from "./IAutoMoviePopulationDressing";

/**
 * Members in rows and columns, and in layers where there is more than one.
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

  /** How far a member may stand off its place; exact places when absent. */
  dressing?: IAutoMoviePopulationDressing;
}

/** Named shapes of `IAutoMoviePopulationLayoutGrid`. */
export namespace IAutoMoviePopulationLayoutGrid {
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
