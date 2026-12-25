import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_SHAPE } from "./JAVELIN_SHAPE";

/**
 * What a javelin measures where its author says nothing.
 *
 * The weight is the least that the rule admits, and the cord's width is
 * the middle of its range, 150 to 160 mm and 140 to 150 mm.
 */
export const JAVELIN_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeJavelin.Kind,
    Readonly<Record<AutoMovieArchetypeJavelin.Shape, number>>
  >
> = {
  men: { ...JAVELIN_SHAPE, mass: 0.8, cordWidth: 0.155 },
  women: { ...JAVELIN_SHAPE, mass: 0.6, cordWidth: 0.145 },
};
