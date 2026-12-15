import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * The band of the pack's drawn dimension: `croupClearance`, the croup piece's
 * end above the tail's root, one hand's breadth (FM 25-7 par. 13c(1)), over
 * ANSUR II's women's and men's mean hand breadths across the second to fifth
 * metacarpals, 78.2 and 88.3 mm, as the human figure states them
 * (`IAutoMovieHumanArmIdentity.handBreadth`).
 */
export const EQUINE_PACK_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieArchetypeBand>>
> = {
  croupClearance: AutoMovieArchetypeBand.metres(
    0.0782,
    0.0883,
    "ANSUR II hand breadth, women's mean 78.2 mm and men's 88.3 mm, as packages/human's IAutoMovieHumanArmIdentity.handBreadth states them; FM 25-7 par. 13c(1): the croup piece's clearance is one hand's breadth",
  ),
};
