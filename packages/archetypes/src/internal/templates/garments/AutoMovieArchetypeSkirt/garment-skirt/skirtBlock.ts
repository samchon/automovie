import type { AutoMovieArchetypeSkirt } from "../../../../../templates/garments/AutoMovieArchetypeSkirt";
import { SKIRT_BLOCK } from "./SKIRT_BLOCK";

/** The skirt's proportions with what the author states in place of them. */
export function skirtBlock(
  { block }: Pick<AutoMovieArchetypeSkirt.IDraft, "block">,
): AutoMovieArchetypeSkirt.IBlock {
  return { ...SKIRT_BLOCK, ...block };
}
