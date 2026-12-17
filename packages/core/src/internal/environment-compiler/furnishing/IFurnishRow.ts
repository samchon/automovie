import type { IAutoMovieEnvironmentPieceRow } from "@automovie/interface";

import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishSet } from "./IFurnishSet";

/** A repeated group whose pieces stand in the group's own frame. */
export interface IFurnishRow {
  /** What the author states. */
  readonly stated: IAutoMovieEnvironmentPieceRow;

  /** Its admitted pieces. */
  readonly set: IFurnishSet;

  /** Where each stands in the group's frame, in stated order. */
  readonly group: readonly IFurnishPlaced[];
}
