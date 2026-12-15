import type { AutoMovieArchetypeMovingWalkway } from "../../architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { CONVEYANCE_ESTIMATE_SOURCE } from "./CONVEYANCE_ESTIMATE_SOURCE";
import { MOVING_WALKWAY_KONE_SOURCE } from "./MOVING_WALKWAY_KONE_SOURCE";

/** The dimensions' bands. */
export const MOVING_WALKWAY_BANDS: Readonly<
  Record<AutoMovieArchetypeMovingWalkway.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    10,
    250,
    `${MOVING_WALKWAY_KONE_SOURCE}, 5.8 horizontal autowalk lengths`,
  ),
  width: AutoMovieArchetypeBand.metres(
    1,
    1.4,
    `${MOVING_WALKWAY_KONE_SOURCE}, 5.3 horizontal autowalk pallet widths`,
  ),
  handrail: AutoMovieArchetypeBand.metres(
    0.9,
    1.1,
    `${MOVING_WALKWAY_KONE_SOURCE}, 5.12 balustrade heights`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3000,
    30000,
    CONVEYANCE_ESTIMATE_SOURCE,
    true,
  ),
};
