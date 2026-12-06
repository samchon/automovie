import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSnorkel } from "../../props/AutoMovieArchetypeSnorkel";
import { SNORKEL_STAGED_SOURCE } from "../wearable-geometry/SNORKEL_STAGED_SOURCE";

/** Staging bands for the rise and mass of one snorkel. */
export const SNORKEL_BANDS: Readonly<
  Record<AutoMovieArchetypeSnorkel.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.32,
    0.4,
    SNORKEL_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.1,
    0.2,
    SNORKEL_STAGED_SOURCE,
    true,
  ),
};
