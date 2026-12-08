import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { BAG_NIOSH_SOURCE } from "./BAG_NIOSH_SOURCE";

/**
 * The NIOSH optimal handle's diameters, metres, applied to a cased or carried
 * bag's handle bar.
 */
export const BAG_NIOSH_HANDLE: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(0.019, 0.038, BAG_NIOSH_SOURCE, true);
