import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";

/**
 * The javelin cord's width along the shaft, metres, by category: the rule's
 * 150 to 160 mm and 140 to 150 mm, their middles.
 */
export const JAVELIN_CORD_WIDTH: Readonly<
  Record<AutoMovieArchetypeJavelin.Kind, number>
> = {
  men: 0.155,
  women: 0.145,
};
