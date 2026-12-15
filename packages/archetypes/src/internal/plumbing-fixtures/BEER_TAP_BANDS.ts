import type { AutoMovieArchetypeBeerTap } from "../../architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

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
