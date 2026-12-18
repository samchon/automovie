import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { SPINNING_ROD_CRANK_SOURCE } from "../hand-tool-geometry/SPINNING_ROD_CRANK_SOURCE";
import { SPINNING_ROD_RETRIEVE_SOURCE } from "../hand-tool-geometry/SPINNING_ROD_RETRIEVE_SOURCE";
import { SPINNING_ROD_ROD_SOURCE } from "../hand-tool-geometry/SPINNING_ROD_ROD_SOURCE";

/** The sourced bands. */
export const SPINNING_ROD_BANDS: Readonly<
  Record<AutoMovieArchetypeSpinningRod.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(1.5, 2.4, SPINNING_ROD_ROD_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 0.3, 0.5, SPINNING_ROD_ROD_SOURCE),
  retrieve: AutoMovieArchetypeBand.metres(
    0.6,
    0.95,
    SPINNING_ROD_RETRIEVE_SOURCE,
  ),
  crank: AutoMovieArchetypeBand.metres(0.045, 0.055, SPINNING_ROD_CRANK_SOURCE),
};
