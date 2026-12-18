import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { UMBRELLA_POWER_SOURCE } from "../stage-prop-geometry/UMBRELLA_POWER_SOURCE";

/** The band of each free dimension the models do not read. */
export const UMBRELLA_BANDS: Readonly<
  Record<Extract<AutoMovieArchetypeUmbrella.Dimension, "gripDiameter">, IAutoMovieModelBand>
> = {
  gripDiameter: AutoMovieArchetypeBand.metres(
    0.03,
    0.04,
    UMBRELLA_POWER_SOURCE,
    true,
  ),
};
