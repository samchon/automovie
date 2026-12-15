import type { AutoMovieArchetypeTap } from "../../architecture/interior/AutoMovieArchetypeTap";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { TAP_GROHE } from "./TAP_GROHE";
import { TAP_UNREAD } from "./TAP_UNREAD";

/** The band of each free dimension. */
export const TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeTap.Dimension, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(0.146, 0.169, TAP_GROHE),
  diameter: AutoMovieArchetypeBand.metres(
    0.035,
    0.05,
    `the body's diameter: ${TAP_UNREAD}`,
    true,
  ),
  reach: AutoMovieArchetypeBand.metres(0.106, 0.109, TAP_GROHE),
  outlet: AutoMovieArchetypeBand.metres(0.056, 0.095, TAP_GROHE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.8,
    2,
    `the weight: ${TAP_UNREAD}`,
    true,
  ),
};
