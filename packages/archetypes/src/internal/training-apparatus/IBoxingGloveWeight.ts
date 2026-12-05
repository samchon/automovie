import type { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";

export interface IBoxingGloveWeight {
  name: AutoMovieArchetypeBoxingGlove.Weight | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeBoxingGlove.Dimension, number>>
  >;
}
