import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { DOOR_ADA } from "./DOOR_ADA";

/**
 * The bands every door shares.
 */
export const DOOR_LEAF: Readonly<
  Partial<Record<AutoMovieArchetypeDoor.Dimension, IAutoMovieModelBand>>
> = {
  force: AutoMovieArchetypeBand.of(
    "N",
    11,
    22.2,
    `${DOOR_ADA} 404.2.9, interior hinged and sliding doors open with at most 5 lbf (22.2 N); the lower end is half of it, an estimate`,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    25,
    45,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
