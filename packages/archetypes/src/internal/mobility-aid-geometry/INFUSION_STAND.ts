import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";

/**
 * The infusion stand's read construction, metres and kilograms: its castors'
 * and base legs' diameters, its outer tube's length, its inner tube's
 * diameter and its weighted base's mass, Provita's I-PRE003 / I-PRE013; its
 * five legs are counted in the catalogue's photographs of the stand (pp. 13
 * and 16), as its text states no count.
 */
export const INFUSION_STAND: Readonly<AutoMovieArchetypeMobilityAid.IStand> = {
  legs: 5,
  castor: 0.075,
  leg: 0.0337,
  outer: 1.2,
  inner: 0.025,
  base: 8.9,
};
