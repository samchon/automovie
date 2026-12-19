import type { IAutoMovieEnvironmentPieceRow } from "@automovie/interface";

import type { IFurnishMove } from "./IFurnishMove";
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

  /** Its pieces that overrides stand elsewhere, in the overrides' order. */
  readonly moves: readonly IFurnishMove[];
}
