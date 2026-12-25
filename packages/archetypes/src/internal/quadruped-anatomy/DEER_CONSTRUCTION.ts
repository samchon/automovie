import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";

/**
 * Estimated lean of the beams' roots, tines per beam, their length/main-beam and
 * radius/main-beam ratios and their own lean.
 */
export const DEER_CONSTRUCTION: Readonly<AutoMovieArchetypeDeer.IConstruction> = {
  rootLean: 45,
  tines: 2,
  tineLength: 0.28,
  tineRadius: 0.6,
  tineLean: 45,
};
