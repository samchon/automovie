import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { BAG_NIOSH_HANDLE } from "./BAG_NIOSH_HANDLE";
import { BAG_WEBBING_SOURCE } from "./BAG_WEBBING_SOURCE";

/** The same diameters applied to a strap's webbing. */
export const BAG_NIOSH_WEBBING: IAutoMovieModelBand =
  AutoMovieArchetypeBand.metres(
    BAG_NIOSH_HANDLE.minimum,
    BAG_NIOSH_HANDLE.maximum,
    BAG_WEBBING_SOURCE,
    true,
  );
