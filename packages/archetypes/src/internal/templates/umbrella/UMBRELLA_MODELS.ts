import type { AutoMovieArchetypeUmbrella } from "../../../templates/props/household/AutoMovieArchetypeUmbrella";

export const UMBRELLA_MODELS: Readonly<Record<Exclude<AutoMovieArchetypeUmbrella.Model, "specimen">, AutoMovieArchetypeUmbrella.Figures>> = {
  classic: { length: 0.84, canopy: 1.2, mass: 0.66 },
  exec: { length: 0.955, canopy: 1.38, mass: 0.91 },
};
