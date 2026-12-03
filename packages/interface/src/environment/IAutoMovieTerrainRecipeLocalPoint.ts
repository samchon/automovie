import type { IAutoMovieTerrainRecipe } from "./IAutoMovieTerrainRecipe";

/** A plan point given in terrain-local coordinates. */
export interface IAutoMovieTerrainRecipeLocalPoint
  extends IAutoMovieTerrainRecipe.IXzPoint {
  /**
   * Discriminant of the terrain-local plan point; may be omitted, in which
   * case the missing `anchor` identifies it.
   */
  type?: "local";
  /** Never present: a local plan point names no frame. */
  readonly anchor?: never;
}
