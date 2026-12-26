import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { UNDERWEAR_CUTS } from "./UNDERWEAR_CUTS";

/** One garment's cut: the named one, with what the author states in place of its figures. */
export function underwearCut<Garment extends keyof Underwear.ICuts>(
  { fit, cut }: Underwear.IBlockDraft,
  garment: Garment,
): Underwear.ICuts[Garment] {
  return { ...UNDERWEAR_CUTS[fit ?? "block"][garment], ...cut?.[garment] };
}
