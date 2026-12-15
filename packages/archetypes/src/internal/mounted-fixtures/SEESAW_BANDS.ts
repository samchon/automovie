import type { AutoMovieArchetypeSeesaw } from "../../architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { PLAYGROUND_ESTIMATE_SOURCE } from "../playground-mechanisms/PLAYGROUND_ESTIMATE_SOURCE";

/** The dimensions' bands. */
export const SEESAW_BANDS: Readonly<Record<AutoMovieArchetypeSeesaw.Dimension, IAutoMovieArchetypeBand>> = {
  pivot: AutoMovieArchetypeBand.metres(
    0.45,
    0.65,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    2.8,
    3.8,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    20,
    60,
    PLAYGROUND_ESTIMATE_SOURCE,
    true,
  ),
};
