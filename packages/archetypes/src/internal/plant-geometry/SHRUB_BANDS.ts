import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeShrub } from "../../nature/AutoMovieArchetypeShrub";

/** NC State Extension's Plant Toolbox entry for common boxwood. */
const NC_STATE: string =
  "NC State Extension Gardener Plant Toolbox, Buxus sempervirens (https://plants.ces.ncsu.edu/plants/buxus-sempervirens/)";

/** A common boxwood's (Buxus sempervirens) height, width and mass. */
export const SHRUB_BANDS: Readonly<
  Record<AutoMovieArchetypeShrub.Dimension, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(1.524, 6.096, `${NC_STATE}: height 5 ft to 20 ft`),
  width: AutoMovieArchetypeBand.metres(1.524, 4.572, `${NC_STATE}: width 5 ft to 15 ft`),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    30,
    500,
    "a mature boxwood's typical fresh aboveground mass, not read at a source",
    true,
  ),
};
