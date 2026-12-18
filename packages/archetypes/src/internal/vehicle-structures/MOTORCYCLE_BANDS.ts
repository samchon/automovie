import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MOTORCYCLE_TRIANGLE_SOURCE } from "../road-vehicle-geometry/MOTORCYCLE_TRIANGLE_SOURCE";

/**
 * The band of each dimension no machine's maker states, by kind; the others
 * are the read model's (`MOTORCYCLE_MODELS`).
 */
export const MOTORCYCLE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMotorcycle.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  motorcycle: {
    gripDiameter: AutoMovieArchetypeBand.metres(
      (7 / 8) * AutoMovieArchetypeUnits.INCH,
      (7 / 8) * AutoMovieArchetypeUnits.INCH,
      "the 7/8 in handlebar, not read at a source",
      true,
    ),
    footrestHeight: AutoMovieArchetypeBand.metres(
      0.3,
      0.38,
      MOTORCYCLE_TRIANGLE_SOURCE,
      true,
    ),
  },
  scooter: {
    gripDiameter: AutoMovieArchetypeBand.metres(
      (7 / 8) * AutoMovieArchetypeUnits.INCH,
      (7 / 8) * AutoMovieArchetypeUnits.INCH,
      "the 7/8 in handlebar, not read at a source",
      true,
    ),
    footrestHeight: AutoMovieArchetypeBand.metres(
      0.25,
      0.3,
      MOTORCYCLE_TRIANGLE_SOURCE,
      true,
    ),
  },
};
