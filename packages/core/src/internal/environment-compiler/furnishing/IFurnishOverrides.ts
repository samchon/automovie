import type { IAutoMovieEnvironmentRelationAt } from "@automovie/interface";

import type { IFurnishMove } from "./IFurnishMove";

/** A furnishing's overrides, resolved by the names of its pieces. */
export interface IFurnishOverrides {
  /** The places that replace the relations of pieces, by piece id. */
  readonly pieces: ReadonlyMap<string, IAutoMovieEnvironmentRelationAt>;

  /** The moved pieces of each row, by row id. */
  readonly moves: ReadonlyMap<string, readonly IFurnishMove[]>;
}
