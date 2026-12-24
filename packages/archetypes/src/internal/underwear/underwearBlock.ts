import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_BLOCKS } from "./UNDERWEAR_BLOCKS";

/** One garment's block with what the author states in place of its proportions. */
export function underwearBlock<Garment extends keyof Underwear.IBlocks>(
  { block }: Pick<Underwear.IParams, "block">,
  garment: Garment,
): Underwear.IBlocks[Garment] {
  return { ...UNDERWEAR_BLOCKS[garment], ...block?.[garment] };
}
