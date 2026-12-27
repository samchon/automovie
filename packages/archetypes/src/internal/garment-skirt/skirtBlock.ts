import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";
import { SKIRT_BLOCK } from "./SKIRT_BLOCK";

/** The skirt's proportions with what the author states in place of them. */
export function skirtBlock(
  { block }: Pick<Skirt.IDraft, "block">,
): Skirt.IBlock {
  return { ...SKIRT_BLOCK, ...block };
}
