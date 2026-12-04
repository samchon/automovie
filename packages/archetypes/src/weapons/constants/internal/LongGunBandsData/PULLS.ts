import { AutoMovieArchetypeUnits } from "../../../../core/AutoMovieArchetypeUnits";

import type { IPulls } from "./IPulls";

/*
 * The two pulls read on the gun pages here, which a gun whose pull no record
 * gives borrows.
 */
export const PULLS: Readonly<IPulls> = {
  shotgun: 13.87 * AutoMovieArchetypeUnits.INCH,
  lever: 13.38 * AutoMovieArchetypeUnits.INCH,
};
