import type { IAutoMoviePopulationDressing } from "./IAutoMoviePopulationDressing";

/**
 * Members in rows that widen by one on each side, the first alone at the anchor
 * and the others behind it along +Z, as wild geese fly.
 */
export interface IAutoMoviePopulationLayoutWedge {
  /** The members stand in widening rows. */
  kind: "wedge";

  /** Distance between neighbours in a row and between rows, metres. */
  spacing: IAutoMoviePopulationLayoutWedge.ISpacing;

  /** How far a member may stand off its place; exact places when absent. */
  dressing?: IAutoMoviePopulationDressing;
}

/** Named shapes of `IAutoMoviePopulationLayoutWedge`. */
export namespace IAutoMoviePopulationLayoutWedge {
  /** The `spacing` of `IAutoMoviePopulationLayoutWedge`. */
  export interface ISpacing {
    /**
     * Between the members of one row.
     *
     * @exclusiveMinimum 0
     */
    x: number;

    /**
     * Between rows.
     *
     * @exclusiveMinimum 0
     */
    z: number;
  }
}
