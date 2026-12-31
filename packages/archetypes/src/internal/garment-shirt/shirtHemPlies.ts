import type { AutoMovieArchetypeShirt } from "../../models/garment/AutoMovieArchetypeShirt";

/** Turn a closed front's hem once and a buttoned front's twice, including at a skirt hem. */
export function shirtHemPlies({ closed, plies }: AutoMovieArchetypeShirt.IDraft): number {
  return plies?.hem ?? (closed ? 2 : 3);
}
