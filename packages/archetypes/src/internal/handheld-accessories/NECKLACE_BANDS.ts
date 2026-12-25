import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { MEDAL_MEDAL_SOURCE } from "../wearable-geometry/MEDAL_MEDAL_SOURCE";
import { MEDAL_RIBBON_SOURCE } from "../wearable-geometry/MEDAL_RIBBON_SOURCE";
import { NECKLACE_BREADTH_SOURCE } from "../wearable-geometry/NECKLACE_BREADTH_SOURCE";
import { NECKLACE_CHAIN_MASS_SOURCE } from "../wearable-geometry/NECKLACE_CHAIN_MASS_SOURCE";
import { NECKLACE_CHAIN_SOURCE } from "../wearable-geometry/NECKLACE_CHAIN_SOURCE";

/** Per-kind bands for the nominal perimeter, breadth, disc diameter and mass. */
export const NECKLACE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeNecklace.Kind,
    Readonly<
      Record<AutoMovieArchetypeNecklace.MeasuredDimension, IAutoMovieModelBand | IAutoMovieModelValue>
    >
  >
> = {
  chain: {
    length: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      NECKLACE_CHAIN_SOURCE,
    ),
    breadth: AutoMovieArchetypeBand.metres(0.2, 0.22, NECKLACE_BREADTH_SOURCE),
    disc: AutoMovieArchetypeBand.value(
      "m",
      0.012,
      NECKLACE_CHAIN_MASS_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.01,
      0.04,
      NECKLACE_CHAIN_MASS_SOURCE,
    ),
  },
  ribbon: {
    length: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      MEDAL_RIBBON_SOURCE,
    ),
    breadth: AutoMovieArchetypeBand.metres(0.2, 0.22, NECKLACE_BREADTH_SOURCE),
    disc: AutoMovieArchetypeBand.metres(
      3 * AutoMovieArchetypeUnits.INCH,
      0.085,
      MEDAL_MEDAL_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of("kg", 0.45, 0.556, MEDAL_MEDAL_SOURCE),
  },
};
