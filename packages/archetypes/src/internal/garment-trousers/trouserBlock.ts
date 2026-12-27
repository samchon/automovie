import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { TITAN_BLOCK } from "./TITAN_BLOCK";

/** The trouser block with what the author states in place of its shares. */
export function trouserBlock(
  { block }: Pick<Trousers.IParams, "block">,
): Trousers.IBlock {
  return { ...TITAN_BLOCK, ...block };
}
