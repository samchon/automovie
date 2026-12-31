import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { TITAN_BLOCK } from "./TITAN_BLOCK";

/** The trouser block with what the author states in place of its shares. */
export function trouserBlock(
  { block }: Pick<AutoMovieArchetypeTrousers.IParams, "block">,
): AutoMovieArchetypeTrousers.IBlock {
  return { ...TITAN_BLOCK, ...block };
}
