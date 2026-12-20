import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { CLUB_BATON_SOURCE } from "./CLUB_BATON_SOURCE";

/**
 * The retained free-dimension bands.
 */
export const CLUB_BUILD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeClub.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeClub.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  bat: {},
  baton: {
    diameter: AutoMovieArchetypeBand.metres(
      1.25 * AutoMovieArchetypeUnits.INCH,
      1.25 * AutoMovieArchetypeUnits.INCH,
      CLUB_BATON_SOURCE,
    ),
  },
};
