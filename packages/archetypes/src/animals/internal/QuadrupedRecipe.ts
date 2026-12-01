import { EquineNodding } from "../equine/EquineNodding";

/*
 * The recipe values AutoMovieArchetypeQuadruped publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace QuadrupedRecipe {
  /*
   * Equid head-carried vocabulary: neck, head, bridle, optional ear plates, the
   * optional jaw, upper lip and nostrils.
   */
  export const BRIDLED: readonly string[] = EquineNodding;
}
