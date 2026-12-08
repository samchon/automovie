import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFoot } from "./IFoot";

/**
 * A foot whose sole bears on the floor and the toe datum's world-metre target.
 */
export interface IHeel extends IFoot {
  target: IAutoMovieVector3;
}
