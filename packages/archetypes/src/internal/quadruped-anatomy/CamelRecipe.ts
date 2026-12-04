import type { AutoMovieArchetypeCamel } from "../../animals/AutoMovieArchetypeCamel";

/*
 * The recipe values AutoMovieArchetypeCamel publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace CamelRecipe {
  /*
   * Named normalized hump estimates: radius/withers and distance behind trunk
   * midpoint/trunk length.
   */
  export const CONSTRUCTION: Readonly<AutoMovieArchetypeCamel.IConstruction> = {
    humpRadius: 0.12,
    humpBehind: 0.1,
  };
}
