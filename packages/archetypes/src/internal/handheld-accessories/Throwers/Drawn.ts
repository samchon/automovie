import type { AutoMovieArchetypeLongTool } from "../../../props/AutoMovieArchetypeLongTool";

/**
 * A long tool's drawn dimensions.
 */
export type Drawn = Readonly<
  Partial<Record<AutoMovieArchetypeLongTool.Dimension, number>>
>;
