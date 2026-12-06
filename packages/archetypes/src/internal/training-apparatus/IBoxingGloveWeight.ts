import type { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";

export interface IBoxingGloveWeight {
  name: AutoMovieArchetypeBoxingGlove.Weight;
  figures: Readonly<{ mass: number }>;
}
