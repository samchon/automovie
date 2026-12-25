import type { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";

/**
 * What a hurdle measures where its author says nothing, metres and kilograms.
 *
 * The top bar is the rule's 70 mm high (`HURDLE_RULE_SOURCE`). The rule asks
 * for a rounded edge, a frame with a cross bar and counterweights and gives
 * none of their sizes, so the rest is estimated. Where the weights stand is a
 * setting: an official slides them until the hurdle tilts under the force of
 * its height.
 */
export const HURDLE_REFERENCE = {
  barHeight: 0.07,
  barEdge: 0.004,
  railHeight: 0.45,
  weight: 3.7,
  weightLength: 0.16,
  weightHeight: 0.1,
  weightSetback: 0.4,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeHurdle.Dimension, number>>
>;
