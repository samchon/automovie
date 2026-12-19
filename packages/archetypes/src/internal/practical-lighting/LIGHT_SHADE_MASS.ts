import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";

/**
 * Shade masses in kilograms for the RINGSTA table and floor forms.
 * The respective 0.19 and 0.49 kilogram values set the shade's share
 * of the standing model's total mass.
 */
export const LIGHT_SHADE_MASS: Readonly<
  Record<AutoMovieArchetypeStandingLamp.Kind, number>
> = {
  tableLamp: 0.19,
  floorLamp: 0.49,
};
