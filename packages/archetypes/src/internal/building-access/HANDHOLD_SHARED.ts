import type { AutoMovieArchetypeHandhold } from "../../architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HANDHOLD_CFR } from "./HANDHOLD_CFR";
import { HANDHOLD_DULUTH } from "./HANDHOLD_DULUTH";

/**
 * The bands every handhold shares.
 */
export const HANDHOLD_SHARED: Readonly<
  Partial<
    Record<AutoMovieArchetypeHandhold.Dimension, IAutoMovieArchetypeBand>
  >
> = {
  height: AutoMovieArchetypeBand.metres(
    70 * AutoMovieArchetypeUnits.INCH,
    70 * AutoMovieArchetypeUnits.INCH,
    `${HANDHOLD_DULUTH}; the model takes the least`,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    1.25 * AutoMovieArchetypeUnits.INCH,
    1.5 * AutoMovieArchetypeUnits.INCH,
    HANDHOLD_CFR,
  ),
};
