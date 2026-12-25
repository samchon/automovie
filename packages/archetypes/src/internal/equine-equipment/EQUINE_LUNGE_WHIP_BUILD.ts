import type { AutoMovieArchetypeLungeWhip } from "../../models/animals/equine/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A lunge whip's own sizes where the author states none.
 *
 * Read from the Weaver Leather lunge whip's retailer listing (Farm & Fleet):
 * the 65 in shaft, the 67 in lash and the 11 in popper. The handle, every
 * thickness and the mass are estimates.
 */
export const EQUINE_LUNGE_WHIP_BUILD: Readonly<AutoMovieArchetypeLungeWhip.IBuild> = {
  shaft: 65 * AutoMovieArchetypeUnits.INCH,
  lash: 67 * AutoMovieArchetypeUnits.INCH,
  popper: 11 * AutoMovieArchetypeUnits.INCH,
  handle: 0.3,
  handleRadius: 0.013,
  stockRadius: 0.006,
  lashRadius: 0.003,
  popperRadius: 0.0015,
  mass: 0.25,
};
