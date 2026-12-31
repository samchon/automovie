import type { AutoMovieArchetypeFaceMask } from "../../../../../templates/props/AutoMovieArchetypeFaceMask";

/**
 * A mask's cords, wire and pleats where the author states none. The sizes are
 * estimates that an author can state over.
 */
export const FACE_MASK_BUILD: Readonly<AutoMovieArchetypeFaceMask.IBuild> = {
  cord: 0.0012,
  cordDensity: 0.3,
  loops: { lower: 0.25, upper: 0.75 },
  pleats: { lower: 0.25, middle: 0.5, upper: 0.75 },
  pleatSpan: 0.98,
  pleatWidth: 1,
  ends: 0.5,
  bridge: 0.5,
  front: 0.5,
  chin: 0.25,
  wire: { width: 1, lean: 26, spread: 25 },
};
