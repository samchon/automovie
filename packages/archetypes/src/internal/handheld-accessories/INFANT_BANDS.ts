import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeInfant } from "../../props/AutoMovieArchetypeInfant";
import { INFANT_STAGED_SOURCE } from "./INFANT_STAGED_SOURCE";

/** Staged bands. */
export const INFANT_BANDS: Readonly<
  Record<AutoMovieArchetypeInfant.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.42,
    0.5,
    INFANT_STAGED_SOURCE,
    true,
  ),
  head: AutoMovieArchetypeBand.metres(
    0.11,
    0.13,
    INFANT_STAGED_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3,
    5,
    INFANT_STAGED_SOURCE,
    true,
  ),
};
