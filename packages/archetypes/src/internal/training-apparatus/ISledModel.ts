import type { AutoMovieArchetypeSled } from "../../gym/AutoMovieArchetypeSled";

export interface ISledModel {
  name: AutoMovieArchetypeSled.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSled.Dimension, number>>
  >;
}
