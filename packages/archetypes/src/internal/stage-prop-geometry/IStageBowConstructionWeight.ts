import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";

export interface IStageBowConstructionWeight {
  figures: Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>;
}
