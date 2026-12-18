import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { PRIMING_WIRE } from "./PRIMING_WIRE";
import { TOOL_PRIMING_SOURCE } from "./TOOL_PRIMING_SOURCE";

/** The field wire's read length and its derived weight. */
export const PRIMING_WIRE_BANDS: Readonly<
  Record<"length" | "mass", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    PRIMING_WIRE.ring + PRIMING_WIRE.field,
    PRIMING_WIRE.ring + PRIMING_WIRE.field,
    `${TOOL_PRIMING_SOURCE}: the 2 in ring and the 8 in field stem`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    PRIMING_WIRE.mass,
    PRIMING_WIRE.mass,
    `${TOOL_PRIMING_SOURCE}: the garrison wire's 0.08 lb scaled by the length of wire in the field wire's ring and 8 in stem over the garrison wire's ring and 14 in stem, a derivation`,
  ),
};
