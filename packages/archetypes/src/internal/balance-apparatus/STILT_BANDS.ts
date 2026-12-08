import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStilt } from "../../gym/AutoMovieArchetypeStilt";

/** The band of each free dimension. */
export const STILT_BANDS: Readonly<
  Record<AutoMovieArchetypeStilt.Dimension, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    0.3,
    1.2,
    "an estimate: from a child's peg stilt to a parade stilt; no maker's sheet was read",
    true,
  ),
  length: AutoMovieArchetypeBand.metres(
    0.22,
    0.3,
    "an estimate: a shoe's length",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1,
    4,
    "an estimate; no maker's sheet was read",
    true,
  ),
};
