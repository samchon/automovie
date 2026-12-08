import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICanopy as ISkydivePathCanopy } from "./ICanopy";

/**
 * One straight or turning canopy interval bound at its start.
 */
export interface ICanopyArc extends ISkydivePathCanopy {
  /**
   * Seconds from canopy inflation.
   */
  start: number;

  /**
   * Signed heading change, degrees per second.
   */
  rate: number;

  /**
   * Displacement from the start of this arc, horizontal world metres.
   */
  at(t: number): IAutoMovieVector3;
}
