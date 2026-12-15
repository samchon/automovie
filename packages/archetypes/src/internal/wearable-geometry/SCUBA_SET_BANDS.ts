import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeScubaSet } from "../../props/equipment/AutoMovieArchetypeScubaSet";
import { SCUBA_SET_STAGED_SOURCE } from "./SCUBA_SET_STAGED_SOURCE";

/** The band of each free dimension. */
export const SCUBA_SET_BANDS: Readonly<
  Record<AutoMovieArchetypeScubaSet.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.6,
    0.7,
    SCUBA_SET_STAGED_SOURCE,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    0.17,
    0.19,
    SCUBA_SET_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of("kg", 15, 20, SCUBA_SET_STAGED_SOURCE, true),
};
