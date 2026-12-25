import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";

/**
 * A volleyball net's own sizes where the author states none, metres: the side
 * bands 9 m apart and the 7 cm top band (FIVB 2.2), and the antennae 80 cm
 * above the net (2.4). The mesh and its twine are estimates.
 */
export const VOLLEYBALL_NET_BUILD: Readonly<AutoMovieArchetypeVolleyballNet.IBuild> = {
  side: 4.5,
  antenna: 0.8,
  band: 0.07,
  pitch: 0.1,
  twine: 0.003,
};
