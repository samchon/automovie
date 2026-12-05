import type { AutoMovieArchetypeSkateboard } from "../../sport/AutoMovieArchetypeSkateboard";

export interface ISkateboardModel {
  name: AutoMovieArchetypeSkateboard.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSkateboard.Dimension, number>>
  >;
}
