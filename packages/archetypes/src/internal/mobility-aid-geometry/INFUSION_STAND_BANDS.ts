import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { INFUSION_STAND } from "./INFUSION_STAND";
import { INFUSION_STAND_SOURCE } from "./INFUSION_STAND_SOURCE";

/** The band of each dimension of the published infusion stand. */
export const INFUSION_STAND_BANDS: Readonly<
  Record<"height" | "diameter" | "width" | "mass", IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    INFUSION_STAND.lowest,
    INFUSION_STAND.highest,
    INFUSION_STAND_SOURCE,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    INFUSION_STAND.leg,
    INFUSION_STAND.leg,
    INFUSION_STAND_SOURCE,
  ),
  width: AutoMovieArchetypeBand.metres(0.63, 0.63, INFUSION_STAND_SOURCE),
  mass: AutoMovieArchetypeBand.of("kg", 12, 12, INFUSION_STAND_SOURCE),
};
