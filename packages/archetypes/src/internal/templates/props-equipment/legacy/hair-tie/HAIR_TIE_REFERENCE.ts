import type { AutoMovieArchetypeHairTie } from "../../../../../templates/props/AutoMovieArchetypeHairTie";

/** What each kind of tie measures where its author says nothing. Estimated. */
export const HAIR_TIE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeHairTie.Kind,
    Readonly<Record<AutoMovieArchetypeHairTie.AuthoredDimension, number>>
  >
> = {
  elasticBand: { diameter: 0.055, thickness: 0.004, stretch: 0.04, mass: 0.002 },
  scrunchie: { diameter: 0.1, thickness: 0.026, stretch: 0.04, mass: 0.01 },
};
