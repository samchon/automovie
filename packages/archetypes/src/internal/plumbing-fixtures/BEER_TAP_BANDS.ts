import type { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";

/** The band of each free dimension. */
export const BEER_TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Dimension, IAutoMovieArchetypeBand>
> = {
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3,
    6,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
