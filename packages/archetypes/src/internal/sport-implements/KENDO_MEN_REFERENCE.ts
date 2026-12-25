import type { AutoMovieArchetypeKendoMen } from "../../models/sport/equipment/AutoMovieArchetypeKendoMen";

/**
 * What it measures where its author says nothing and no share of its outer
 * sizes gives it, metres and degrees. The rules of kendo measure none of these,
 * so they are estimated.
 */
export const KENDO_MEN_REFERENCE = {
  barDiameter: 0.005,
  throatSwing: 30,
  shoulderSpread: 35,
  shoulderSwing: 55,
} as const satisfies Readonly<Partial<Record<AutoMovieArchetypeKendoMen.Dimension, number>>>;
