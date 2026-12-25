import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * One height range the 2010 ADA Standards set, metres above the floor, with the
 * clause that sets it.
 */
export interface IAdaRange {
  /**
   * The least height.
   */
  low: number;

  /**
   * The greatest height.
   */
  high: number;

  /**
   * The clause, quoted with its address.
   */
  source: IAutoMovieModelSource;
}
