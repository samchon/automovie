import type { IAutoMovieSolidCombination } from "@automovie/interface";

/** Conservative model-space bounds and exact closed-cell membership. */
export interface ISolidRegion {
  readonly min: IAutoMovieSolidCombination.Point;
  readonly max: IAutoMovieSolidCombination.Point;
  readonly contains: IAutoMovieSolidCombination.IReader["contains"];
}
