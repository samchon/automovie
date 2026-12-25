import type { AutoMovieArchetypeKendoKote } from "../../models/sport/equipment/AutoMovieArchetypeKendoKote";

/**
 * What it measures where its author says nothing and no share of its outer
 * sizes gives it, metres and degrees. The rules of kendo measure none of these,
 * so they are estimated.
 */
export const KENDO_KOTE_REFERENCE = {
  wristBend: 30,
  thumbGap: 70,
  thumbSpread: 40,
} as const satisfies Readonly<Partial<Record<AutoMovieArchetypeKendoKote.Dimension, number>>>;
