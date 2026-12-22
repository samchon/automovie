import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IFireHydrantBores } from "./IFireHydrantBores";

/**
 * A hydrant's pumper and hose nozzles and its operating nut, metres across.
 *
 * @reference Mueller, Centurion A-403 submittal drawing FH-10018 revision C,
 *   https://www.muellercompany.com/sites/muellercompany.com/files/uploads/media/fh-10018_rev-c.pdf:
 *   the 4 1/2 in pumper nozzle, the 2 1/2 in hose nozzles and the 1 1/2 in
 *   pentagon nut.
 */
export const FIRE_HYDRANT_BORES: Readonly<IFireHydrantBores> = {
  pumper: 4.5 * AutoMovieArchetypeUnits.INCH,
  hose: 2.5 * AutoMovieArchetypeUnits.INCH,
  nut: 1.5 * AutoMovieArchetypeUnits.INCH,
};
