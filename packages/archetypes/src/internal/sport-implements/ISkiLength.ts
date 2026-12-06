import type { AutoMovieArchetypeSki } from "../../sport/AutoMovieArchetypeSki";

export interface ISkiLength {
  name: AutoMovieArchetypeSki.Length;
  figures: Readonly<
    Record<Extract<AutoMovieArchetypeSki.Dimension, "length">, number>
  >;
}
