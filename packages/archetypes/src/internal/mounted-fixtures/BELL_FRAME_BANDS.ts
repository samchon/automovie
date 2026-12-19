import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { BELL_FRAME_BELL } from "./BELL_FRAME_BELL";

/** Scene blockout bands for fictional freestanding scenery. */
export const BELL_FRAME_BANDS: Readonly<Record<AutoMovieArchetypeBellFrame.Dimension, IAutoMovieModelBand>> = {
  width: AutoMovieArchetypeBand.of(
    "m",
    1.3,
    1.8,
    `Fictional frame width. Bell outline reference: ${BELL_FRAME_BELL}`,
    true,
  ),
  depth: AutoMovieArchetypeBand.of("m", 1.1, 1.5, "Fictional frame depth", true),
  height: AutoMovieArchetypeBand.of(
    "m",
    2.45,
    3.1,
    "Fictional ridge height",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    120,
    190,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
