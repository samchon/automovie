import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";

/** The band of each free dimension. */
export const CLIMBING_ROPE_BANDS: Readonly<
  Record<AutoMovieArchetypeClimbingRope.Dimension, IAutoMovieModelBand>
> = {
  anchor: AutoMovieArchetypeBand.metres(
    4,
    12,
    "an estimate: a gym's beam to a helicopter boom over a fast-rope; no rigging sheet was read",
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    4,
    12,
    "an estimate: a gym climbing rope to a fast-rope; no rigging sheet was read",
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.03,
    0.045,
    "an estimate: a gym climbing rope to a fast-rope's thickness; no rigging sheet was read",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3,
    15,
    "an estimate: a fibre rope of the lengths above at 0.6 to 1.2 kg a metre",
    true,
  ),
};
