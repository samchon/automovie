import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { TAP_GROHE } from "./TAP_GROHE";

/** The band of each free dimension. */
export const TAP_BANDS: Readonly<
  Record<"height" | "reach" | "outlet", IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(0.146, 0.169, TAP_GROHE),
  reach: AutoMovieArchetypeBand.metres(0.106, 0.109, TAP_GROHE),
  outlet: AutoMovieArchetypeBand.metres(0.056, 0.095, TAP_GROHE),
};
