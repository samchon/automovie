import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_POT_SOURCE } from "./VESSEL_POT_SOURCE";
import { VESSEL_SAUCEPAN_SOURCE } from "./VESSEL_SAUCEPAN_SOURCE";
import { VESSEL_VASE_SOURCE } from "./VESSEL_VASE_SOURCE";

export const VESSEL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeVessel.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeVessel.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  bowl: {},
  ashtray: {},
  saucepan: {
    diameter: AutoMovieArchetypeBand.metres(0.17, 0.17, VESSEL_SAUCEPAN_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.1, 0.1, VESSEL_SAUCEPAN_SOURCE),
  },
  stockpot: {
    diameter: AutoMovieArchetypeBand.metres(
      9 * AutoMovieArchetypeUnits.INCH,
      9 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
    height: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      6 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
  },
  vase: {
    height: AutoMovieArchetypeBand.metres(0.3, 0.3, VESSEL_VASE_SOURCE),
  },
};
