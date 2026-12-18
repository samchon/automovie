import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { IFireHydrantBores } from "./IFireHydrantBores";

/**
 * The Mueller hydrant's 4 1/2 in pumper, 2 1/2 in hose nozzles and 1 1/2 in
 * operating nut, as `STREET_FIXTURE_MUELLER` reads them.
 */
export const FIRE_HYDRANT_BORES: Readonly<IFireHydrantBores> = {
  pumper: 4.5 * AutoMovieArchetypeUnits.INCH,
  hose: 2.5 * AutoMovieArchetypeUnits.INCH,
  nut: 1.5 * AutoMovieArchetypeUnits.INCH,
};
