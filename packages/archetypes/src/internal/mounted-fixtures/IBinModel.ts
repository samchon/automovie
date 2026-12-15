import type { AutoMovieArchetypeBin } from "../../architecture/structure/AutoMovieArchetypeBin";

/** A drawn bin model and the dimensions it fixes. */
export interface IBinModel {
  name: AutoMovieArchetypeBin.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeBin.Dimension, number>>>;
}
