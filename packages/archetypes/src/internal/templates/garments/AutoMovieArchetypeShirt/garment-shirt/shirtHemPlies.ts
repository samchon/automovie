import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/** Turn a closed front's hem once and a buttoned front's twice, including at a skirt hem. */
export function shirtHemPlies(
  { closed, plies }: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
): number {
  return plies?.hem ?? (closed ? 2 : 3);
}
