import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { BAG_NIOSH_HANDLE } from "./BAG_NIOSH_HANDLE";
import { BAG_WEBBING_SOURCE } from "./BAG_WEBBING_SOURCE";

/**
 * The same diameters applied to a strap's webbing.
 */
export const BAG_NIOSH_WEBBING: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.metres(
    BAG_NIOSH_HANDLE.minimum,
    BAG_NIOSH_HANDLE.maximum,
    BAG_WEBBING_SOURCE,
    true,
  );
