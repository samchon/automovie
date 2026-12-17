import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanBrowPaint } from "./IHumanBrowPaint";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";

/** The skin renderer interpolates paint directly. This reader audits its orientation. */
export interface IHumanBrowBinding extends IHumanBrowPaint {
  /** Read a unit growth tangent at the indexed paint row on the same generation. */
  direction(
    skin: IHumanBrowSkin,
    positions: ArrayLike<number>,
    row: number,
  ): AutoMovieVector3Tuple;
}
