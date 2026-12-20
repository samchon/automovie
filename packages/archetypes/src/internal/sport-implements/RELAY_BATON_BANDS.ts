import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { RELAY_BATON_RULE_SOURCE } from "./RELAY_BATON_RULE_SOURCE";

/** The band of each relay baton dimension. */
export const RELAY_BATON_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeRelayBaton.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.28,
    0.3,
    `${RELAY_BATON_RULE_SOURCE}: 0.28 to 0.30 m long`,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.038,
    0.042,
    `${RELAY_BATON_RULE_SOURCE}: an outside diameter of 40 mm +/- 2 mm`,
  ),
};
