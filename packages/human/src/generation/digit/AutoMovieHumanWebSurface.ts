import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanWebChild,
  IAutoMovieHumanWebColumnPlain,
  IAutoMovieHumanWebSurface,
} from "@automovie/interface";

import { humanWebSurfaceOf } from "../../internal/attachment/web-surface/humanWebSurfaceOf";

/**
 * The third stage of a web's build: the surface's laws. Near a web a column's
 * level and its distance along the ring from the pinch are the chart `z = x +
 * i y` of the saddle at the crest, the branch point `w = sqrt(z)`; the column
 * there is the translational surface of the web's separatrices, `F(u, v) =
 * D(u) + lip(v) - S`. Away from the webs a column is the quintic Hermite of
 * the parent's and child's copied station jets, G2 with both. The rows' levels
 * close on the crest as the square of the row.
 */
export namespace AutoMovieHumanWebSurface {
  /** The surface's laws for a count of rows.
   *
   * @param rows Rows from the parent's ring to the children's sections.
   * @param crestRow The row of the crests. */
  export function of(
    rows: number,
    crestRow: number,
  ): IPrepared {
    return humanWebSurfaceOf(rows, crestRow);
  }

  /** The web's row laws, including a fixed column's chart reader. */
  export interface IPrepared extends Omit<IAutoMovieHumanWebSurface, "chart"> {
    /**
     * Fix one column and child, then read the column's point at fractional row
     * `r`, mm in the registered frame.
     */
    prepareChart(
      col: IAutoMovieHumanWebColumnPlain,
      own: IAutoMovieHumanWebChild,
    ): (r: number) => AutoMovieVector3Tuple;
  }
}
