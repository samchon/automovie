import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { HURDLE_RULE_SOURCE } from "./HURDLE_RULE_SOURCE";

/** The bands every race shares. */
export const HURDLE_SHARED: Readonly<
  Record<"width", IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    1.18,
    1.2,
    `${HURDLE_RULE_SOURCE}: 1.18 to 1.20 m wide`,
  ),
};
