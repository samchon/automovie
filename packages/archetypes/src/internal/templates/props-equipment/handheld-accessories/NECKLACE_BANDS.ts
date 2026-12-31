import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeNecklace } from "../../../../templates/props/AutoMovieArchetypeNecklace";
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
    length: AutoMovieArchetypeDraw.band("m", 
      26 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      NECKLACE_CHAIN_SOURCE,
    ),
    breadth: AutoMovieArchetypeDraw.band("m", 0.2, 0.22, NECKLACE_BREADTH_SOURCE),
    disc: AutoMovieArchetypeDraw.value("m", 0.012, NECKLACE_CHAIN_MASS_SOURCE),
    mass: AutoMovieArchetypeDraw.band(
      "kg",
      0.01,
      0.04,
      NECKLACE_CHAIN_MASS_SOURCE,
    ),
  },
  ribbon: {
    length: AutoMovieArchetypeDraw.band("m", 
      30 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      MEDAL_RIBBON_SOURCE,
    ),
    breadth: AutoMovieArchetypeDraw.band("m", 0.2, 0.22, NECKLACE_BREADTH_SOURCE),
    disc: AutoMovieArchetypeDraw.band("m", 
      3 * AutoMovieArchetypeUnits.INCH,
      0.085,
      MEDAL_MEDAL_SOURCE,
    ),
    mass: AutoMovieArchetypeDraw.band("kg", 0.45, 0.556, MEDAL_MEDAL_SOURCE),
  },
};
