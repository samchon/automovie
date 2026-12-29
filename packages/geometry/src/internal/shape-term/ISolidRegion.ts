import type { IAutoMovieSolidCombination as Solid } from "@automovie/interface";

/** Conservative model-space bounds and exact closed-cell membership. */
export interface ISolidRegion {
  readonly min: Solid.Point;
  readonly max: Solid.Point;
  readonly contains: Solid.IReader["contains"];
}
