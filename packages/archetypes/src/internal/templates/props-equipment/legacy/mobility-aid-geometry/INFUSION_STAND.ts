import type { AutoMovieArchetypeInfusionStand } from "../../../../../templates/props/AutoMovieArchetypeInfusionStand";

/**
 * The infusion stand's read construction, metres and kilograms: its castors'
 * and base legs' diameters, its outer tube's length, its inner tube's diameter,
 * its regulating range, its four hooks and its weighted base's mass, Provita's
 * I-PRE003 / I-PRE013; its five legs are counted in the catalogue's photographs
 * of the stand (pp. 13 and 16), as its text states no count.
 *
 * The shapes of a castor and of a hook are estimated: no source measures them.
 */
export const INFUSION_STAND: Readonly<AutoMovieArchetypeInfusionStand.IStand> = {
  legs: 5,
  castor: 0.075,
  leg: 0.0337,
  outer: 1.2,
  inner: 0.025,
  lowest: 1.43,
  highest: 2.26,
  base: 8.9,
  hooks: 4,
  wheel: { width: 0.024, gap: 0.01, fork: 0.008, trail: 0.02 },
  hook: { reach: 0.07, drop: 0.03, wire: 0.006 },
};
