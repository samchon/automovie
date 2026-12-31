import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_BLOCKS } from "./UNDERWEAR_BLOCKS";

/** One garment's block with what the author states in place of its proportions. */
export function underwearBlock<Garment extends keyof AutoMovieArchetypeUnderwear.IBlocks>(
  { block }: Pick<AutoMovieArchetypeUnderwear.IParams, "block">,
  garment: Garment,
): AutoMovieArchetypeUnderwear.IBlocks[Garment] {
  return { ...UNDERWEAR_BLOCKS[garment], ...block?.[garment] };
}
