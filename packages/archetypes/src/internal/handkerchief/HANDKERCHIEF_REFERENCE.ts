import type { AutoMovieArchetypeHandkerchief } from "../../models/props/household/AutoMovieArchetypeHandkerchief";

/**
 * One cotton square for display and for callers without a measured one. The
 * thickness is an estimate.
 *
 * @reference [IS 1939-1975](https://law.resource.org/pub/in/bis/S12/is.1939.1975.pdf):
 *   38 x 38 cm smallest size in Table 2 and variety 1 thread areal mass in
 *   Table 1
 */
export const HANDKERCHIEF_REFERENCE: Readonly<AutoMovieArchetypeHandkerchief.ICloth> = {
  sideLength: 0.38,
  thickness: 0.0004,
  arealMass: 0.102,
};
