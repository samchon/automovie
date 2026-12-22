import type { IAutoMovieTerrainRecipe } from "./IAutoMovieTerrainRecipe";

/** The `kind: "plane"` variant of `Relief`. */
export interface IAutoMovieTerrainRecipeReliefPlane {
  /** Constant grade on the two plan axes. */
  kind: "plane";
  /** Vertical offset in metres at the terrain origin. */
  height: number;
  /** Rise per metre in positive X and Z, respectively. */
  slope: IAutoMovieTerrainRecipe.ISlope;
}
