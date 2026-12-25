import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";

/**
 * Estimated sizes of what no source measures: an apple's stalk and a
 * drumstick's bare knuckle, which also sizes its grip, metres.
 */
export const FOOD_SIZES: Readonly<
  Record<AutoMovieArchetypeFood.Kind, AutoMovieArchetypeFood.Figures>
> = {
  bread: {},
  apple: { stalkLength: 0.015, stalkDiameter: 0.004 },
  drumstick: { knuckleLength: 0.03, knuckleDiameter: 0.015 },
};
