import type { IAutoMovieTransform } from "@automovie/interface";

import type { ICentre } from "./ICentre";

/**
 * The anchor and centre space read at a knot.
 */
export interface IKnot {
  time: number;
  anchor: IAutoMovieTransform;
  centre: ICentre;
}
