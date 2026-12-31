import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { IVesselInputs } from "./IVesselInputs";
import { VESSEL_POT_SOURCE } from "./VESSEL_POT_SOURCE";
import { VESSEL_SAUCEPAN_SOURCE } from "./VESSEL_SAUCEPAN_SOURCE";
import { VESSEL_VASE_SOURCE } from "./VESSEL_VASE_SOURCE";

/** The published sizes of each vessel; what a source leaves out is left out here. */
export const VESSEL_BANDS = {
  bowl: {},
  ashtray: {},
  saucepan: {
    diameter: AutoMovieArchetypeDraw.value("m", 0.17, VESSEL_SAUCEPAN_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 0.1, VESSEL_SAUCEPAN_SOURCE),
  },
  stockpot: {
    diameter: AutoMovieArchetypeDraw.value(
      "m",
      9 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
    height: AutoMovieArchetypeDraw.value(
      "m",
      6 * AutoMovieArchetypeUnits.INCH,
      VESSEL_POT_SOURCE,
    ),
  },
  vase: {
    height: AutoMovieArchetypeDraw.value("m", 0.3, VESSEL_VASE_SOURCE),
  },
} satisfies Readonly<
  Record<
    IVesselInputs.Kind,
    Readonly<
      Partial<Record<IVesselInputs.Dimension, IAutoMovieModelValue>>
    >
  >
>;
