import type { AutoMovieArchetypeSki } from "../../sport/AutoMovieArchetypeSki";

export interface ISkiLength {
  name: AutoMovieArchetypeSki.Length | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeSki.Dimension, number>>>;
}
