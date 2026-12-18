import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { BAG_NIOSH_SOURCE } from "./BAG_NIOSH_SOURCE";

/**
 * The NIOSH optimal handle's diameters, metres, applied to a cased or carried
 * bag's handle bar.
 */
export const BAG_NIOSH_HANDLE: IAutoMovieModelBand =
  AutoMovieArchetypeBand.metres(0.019, 0.038, BAG_NIOSH_SOURCE, true);
