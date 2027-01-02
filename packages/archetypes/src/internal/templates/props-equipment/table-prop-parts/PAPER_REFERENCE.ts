import type { AutoMovieArchetypePaper } from "../../../../templates/props/AutoMovieArchetypePaper";

export const PAPER_REFERENCE: Readonly<{
  sheet: Readonly<Record<AutoMovieArchetypePaper.Dimension, number>>;
  foldedMap: Readonly<Pick<AutoMovieArchetypePaper.IFoldedMapParams, "thickness" | "mass">>;
}> = {
  sheet: { width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499 },
  foldedMap: { thickness: 0.007, mass: 0.089 },
};
