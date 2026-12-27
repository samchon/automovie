import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { BRIAN_BLOCK } from "./BRIAN_BLOCK";

/** The body block with what the author states in place of its shares. */
export function shirtBlock(
  { block }: Pick<Shirt.IParams, "block">,
): Shirt.IBlock {
  return { ...BRIAN_BLOCK, ...block };
}
