import type { AutoMovieArchetypeUnderwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { BIBI_BLOCK } from "./BIBI_BLOCK";
import { BRUCE_BLOCK } from "./BRUCE_BLOCK";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";

/** The proportions of each garment that no cut names. */
export const UNDERWEAR_BLOCKS: AutoMovieArchetypeUnderwear.IBlocks = {
  bra: BIBI_BLOCK,
  briefs: UMBRA_BLOCK,
  boxerBriefs: BRUCE_BLOCK,
};
