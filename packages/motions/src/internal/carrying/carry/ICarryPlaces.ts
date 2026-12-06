import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { ICarryHold } from "./ICarryHold";

/**
 * The loaded hands' holds and the defaults they read.
 */
export interface ICarryPlaces {
  holds: ICarryHold[];
  uses: IAutoMovieMotionHumanDefault.IUse[];
}
