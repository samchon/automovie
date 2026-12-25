import type { AutoMovieArchetypeHalter } from "../../models/animals/equine/AutoMovieArchetypeHalter";

/**
 * A halter's own sizes where the author states none: all of it is an estimate,
 * since the halter listings read give strap lengths only.
 */
export const EQUINE_HALTER_BUILD: Readonly<AutoMovieArchetypeHalter.IBuild> = {
  width: 0.025,
  thickness: 0.006,
  noseband: 0.7,
  buckle: { length: 0.03, width: 0.035, thickness: 0.004 },
  open: 120,
  mass: 0.4,
};
