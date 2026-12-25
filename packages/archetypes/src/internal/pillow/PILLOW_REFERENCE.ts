import type { AutoMovieArchetypePillow } from "../../models/props/household/AutoMovieArchetypePillow";

/** One layout of each kind of pillow. The sizes are estimates that an author can state over. */
export const PILLOW_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypePillow.Kind,
    Readonly<Record<AutoMovieArchetypePillow.Dimension, number>>
  >
> = {
  bed: { width: 0.6, length: 0.4, thickness: 0.14, seam: 0.012, mass: 0.9 },
  throwCushion: {
    width: 0.45,
    length: 0.45,
    thickness: 0.15,
    seam: 0.01,
    mass: 0.6,
  },
};
