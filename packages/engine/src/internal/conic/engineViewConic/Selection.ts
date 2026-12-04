import type { IAutoMovieViewConic } from "@automovie/interface";

/*
 * Numeric branch data shared before either capability performs its inverse.
 */
export interface Selection {
  /*
   * Original quarter.
   */
  q: number;
  /*
   * Original-quarter angle.
   */
  local: number;
  /*
   * Distance to its final end.
   */
  toEnd: number;
  /*
   * Selected source quarter.
   */
  arc: IAutoMovieViewConic.IQuarter;
  /*
   * Actual rational piece.
   */
  kind: IAutoMovieViewConic.IRay["kind"];
}
