import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_CORD_WIDTH } from "./JAVELIN_CORD_WIDTH";

/** The profile and the head, which both categories share. */
const SHARED = {
  headLength: 0.29,
  tip: 0.003,
  nose: 0.7,
  headEnd: 0.79,
  front: 0.89,
  rear: 0.93,
  tail: 0.5,
  end: 0.006,
} as const;

/**
 * What a javelin measures where its author says nothing.
 *
 * The weight is the least that the rule admits, and the cord's width and the
 * head's length are the middles of its ranges. The shares of the shaft's
 * thickest diameter lie on the allowed side of its four gauges, 80 and 90% ahead
 * of the grip and 90 and 40% behind it, and make a slightly convex profile. They
 * and the two ends' diameters are authored.
 */
export const JAVELIN_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeJavelin.Kind,
    Readonly<Record<AutoMovieArchetypeJavelin.Shape, number>>
  >
> = {
  men: { ...SHARED, mass: 0.8, cordWidth: JAVELIN_CORD_WIDTH.men },
  women: { ...SHARED, mass: 0.6, cordWidth: JAVELIN_CORD_WIDTH.women },
};
