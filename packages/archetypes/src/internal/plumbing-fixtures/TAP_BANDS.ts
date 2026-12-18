import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeTap } from "../../models/architecture/interior/AutoMovieArchetypeTap";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { TAP_GROHE } from "./TAP_GROHE";
import { TAP_UNREAD } from "./TAP_UNREAD";

/** The band of each free dimension. */
export const TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeTap.Dimension, IAutoMovieModelBand>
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
