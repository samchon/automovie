import type { AutoMovieArchetypeCamel } from "../../animals/AutoMovieArchetypeCamel";

/*
 * The recipe values AutoMovieArchetypeCamel publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/**
 * Named normalized hump estimates: radius/withers and distance behind trunk
 * midpoint/trunk length.
 */
const CONSTRUCTION: Readonly<AutoMovieArchetypeCamel.IConstruction> = {
  humpRadius: 0.12,
  humpBehind: 0.1,
};

export const CamelRecipe = {
  CONSTRUCTION,
} as const;
