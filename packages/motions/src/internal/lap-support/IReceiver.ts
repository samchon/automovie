import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IThigh } from "./IThigh";

/**
 * A receiving thigh's pairing and its outward normal at a second.
 */
export interface IReceiver {
  pair: IThigh["pair"];
  normal: IAutoMovieVector3;
}
