import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_CUTS } from "./UNDERWEAR_CUTS";

/** One garment's cut: the named one, with what the author states in place of its figures. */
export function underwearCut<Garment extends keyof AutoMovieArchetypeUnderwear.ICuts>(
  { fit, cut }: AutoMovieArchetypeUnderwear.IBlockDraft,
  garment: Garment,
): AutoMovieArchetypeUnderwear.ICuts[Garment] {
  return { ...UNDERWEAR_CUTS[fit ?? "block"][garment], ...cut?.[garment] };
}
