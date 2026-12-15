import type { AutoMovieArchetypeEscalator } from "../../architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { CONVEYANCE_ESTIMATE_SOURCE } from "./CONVEYANCE_ESTIMATE_SOURCE";
import { ESCALATOR_KONE_SOURCE } from "./ESCALATOR_KONE_SOURCE";

/** The drawn dimensions' bands. */
export const ESCALATOR_BANDS: Readonly<
  Record<AutoMovieArchetypeEscalator.Drawn, IAutoMovieArchetypeBand>
> = {
  rise: AutoMovieArchetypeBand.metres(
    2,
    12,
    `${ESCALATOR_KONE_SOURCE}, Table 5.2 retail, office and airport rises`,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.58,
    1.1,
    `${ESCALATOR_KONE_SOURCE}, 5.3 EN 115-1 step widths`,
  ),
  handrail: AutoMovieArchetypeBand.metres(
    0.9,
    1.1,
    `${ESCALATOR_KONE_SOURCE}, 5.12 balustrade heights`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    4000,
    12000,
    CONVEYANCE_ESTIMATE_SOURCE,
    true,
  ),
};
