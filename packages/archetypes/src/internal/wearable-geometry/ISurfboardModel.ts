import type { AutoMovieArchetypeSurfboard } from "../../sport/equipment/AutoMovieArchetypeSurfboard";

export interface ISurfboardModel {
  name: AutoMovieArchetypeSurfboard.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>
  >;
}
