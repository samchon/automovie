import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBox } from "../../props/container/AutoMovieArchetypeBox";
import { BOX_CARTON_SOURCE } from "./BOX_CARTON_SOURCE";

/** The band of each free box dimension. */
export const BOX_BANDS: Readonly<
  Record<AutoMovieArchetypeBox.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.of(
    "m",
    (16 + 3 / 8) * AutoMovieArchetypeUnits.INCH,
    18 * AutoMovieArchetypeUnits.INCH,
    BOX_CARTON_SOURCE,
    true,
  ),
  height: AutoMovieArchetypeBand.of(
    "m",
    (12 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    BOX_CARTON_SOURCE,
    true,
  ),
  depth: AutoMovieArchetypeBand.of(
    "m",
    (12 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
    18 * AutoMovieArchetypeUnits.INCH,
    BOX_CARTON_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.4,
    0.9,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
