import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { BRIAN_BLOCK } from "./BRIAN_BLOCK";

/** The body block with what the author states in place of its shares. */
export function shirtBlock(
  { block }: Pick<AutoMovieArchetypeShirt.IParams, "block">,
): AutoMovieArchetypeShirt.IBlock {
  return { ...BRIAN_BLOCK, ...block };
}
