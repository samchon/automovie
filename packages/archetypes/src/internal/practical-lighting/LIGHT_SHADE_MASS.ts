import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";

/**
 * Sourced shade mass in kilograms for the RINGSTA floor form (IKEA 704.053.61,
 * 0.49 kg net). The table shade's net mass is not read at a primary source.
 */
export const LIGHT_SHADE_MASS: Readonly<
  Partial<Record<AutoMovieArchetypeStandingLamp.Kind, number>>
> = {
  floorLamp: 0.49,
};
