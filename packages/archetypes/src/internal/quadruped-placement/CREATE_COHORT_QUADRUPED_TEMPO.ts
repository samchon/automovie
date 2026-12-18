import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../models/core/IAutoMovieArchetypeBand";

/**
 * Coordinate of the table's declared spread; no unreported animal SD is
 * inferred.
 */
export const CREATE_COHORT_QUADRUPED_TEMPO: IAutoMovieArchetypeBand =
  AutoMovieArchetypeBand.of(
    "",
    -1,
    1,
    "authored coordinate of the species table's declared timing spread; deterministic point rows have zero authored spread without claiming a measured standard deviation",
  );
