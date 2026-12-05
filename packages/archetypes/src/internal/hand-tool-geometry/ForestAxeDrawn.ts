import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";

/**
 * A long tool's drawn dimensions.
 */
export type ForestAxeDrawn = Readonly<
  Partial<Record<AutoMovieArchetypeLongTool.Dimension, number>>
>;
