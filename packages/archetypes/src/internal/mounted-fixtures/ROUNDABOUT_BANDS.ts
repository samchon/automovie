import type { AutoMovieArchetypeRoundabout } from "../../architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { PLAYGROUND_ESTIMATE_SOURCE } from "../playground-mechanisms/PLAYGROUND_ESTIMATE_SOURCE";

/** The dimensions' bands. */
export const ROUNDABOUT_BANDS: Readonly<Record<AutoMovieArchetypeRoundabout.Dimension, IAutoMovieArchetypeBand>> = {
  radius: AutoMovieArchetypeBand.metres(
    0.8,
    1.5,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.1,
    0.2,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    30,
    80,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
};
