import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLure } from "../../props/AutoMovieArchetypeLure";
import { LURE_LURE_SOURCE } from "../hand-tool-geometry/LURE_LURE_SOURCE";

/** The sourced bands. */
export const LURE_BANDS: Readonly<
  Record<AutoMovieArchetypeLure.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.02,
    0.05,
    LURE_LURE_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.0025,
    0.013,
    LURE_LURE_SOURCE,
  ),
};
