import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRestCorner } from "./IRestCorner";

/** How a thing that does not rest starts to turn. */
export interface IRestTip {
  /** A corner that stays on the ground. */
  readonly pivot: IRestCorner;

  /** Unit axis through the pivot about which it falls by a positive turn. */
  readonly axis: IAutoMovieVector3;

  /** Whether the centre is right above its support, so that the other way is as good. */
  readonly balanced: boolean;
}
