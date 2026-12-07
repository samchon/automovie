import type { AutoMovieArchetypeSurfboard } from "../../sport/AutoMovieArchetypeSurfboard";

export interface ISurfboardModel {
  name: AutoMovieArchetypeSurfboard.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>
  >;
}
