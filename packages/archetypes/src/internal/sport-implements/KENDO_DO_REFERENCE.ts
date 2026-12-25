import type { AutoMovieArchetypeKendoDo } from "../../models/sport/equipment/AutoMovieArchetypeKendoDo";

/**
 * What it measures where its author says nothing and no share of its outer
 * sizes gives it, metres and degrees. The rules of kendo measure none of these,
 * so they are estimated.
 */
export const KENDO_DO_REFERENCE = {
  chestArc: 110,
} as const satisfies Readonly<Partial<Record<AutoMovieArchetypeKendoDo.Dimension, number>>>;
