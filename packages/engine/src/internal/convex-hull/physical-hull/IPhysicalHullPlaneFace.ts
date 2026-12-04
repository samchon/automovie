import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * One face by its plane and its boundary's indices.
 */
export interface IPhysicalHullPlaneFace {
  /*
   * Outward unit normal, shape-local.
   */
  normal: IAutoMovieVector3;

  /*
   * The plane's distance from the origin along the normal, metres.
   */
  offset: number;

  /*
   * Boundary point indices, counter clockwise seen from outside.
   */
  loop: number[];
}
