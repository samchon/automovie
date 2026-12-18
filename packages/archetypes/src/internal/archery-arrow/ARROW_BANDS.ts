import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeArrow } from "../../models/archery/AutoMovieArchetypeArrow";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { PROJECTILE_ARROW_SOURCE } from "../projectile-geometry/PROJECTILE_ARROW_SOURCE";

/**
 * The band of each free dimension of an arrow left open by its read model:
 * Mary Rose shafts 715 to 854 mm long and 11 to 13 mm across at the shoulder.
 */
export const ARROW_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeArrow.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(0.715, 0.854, PROJECTILE_ARROW_SOURCE),
  diameter: AutoMovieArchetypeBand.metres(
    0.011,
    0.013,
    `${PROJECTILE_ARROW_SOURCE}: AZ472/19's own not stated`,
    true,
  ),
};
