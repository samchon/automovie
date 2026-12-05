import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";

export interface IStageBowConstructionModel {
  name: AutoMovieArchetypeBow.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>;
}
