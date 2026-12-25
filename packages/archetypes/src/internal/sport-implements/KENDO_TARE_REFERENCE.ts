import type { AutoMovieArchetypeKendoTare } from "../../models/sport/equipment/AutoMovieArchetypeKendoTare";

/**
 * What it measures where its author says nothing and no share of its outer
 * sizes gives it, metres and degrees. The rules of kendo measure none of these,
 * so they are estimated.
 */
export const KENDO_TARE_REFERENCE = {
  beltTurn: 25,
  beltBend: 30,
  flapSwing: 90,
} as const satisfies Readonly<Partial<Record<AutoMovieArchetypeKendoTare.Dimension, number>>>;
