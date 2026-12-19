import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { BOX_CARTON_SOURCE } from "./BOX_CARTON_SOURCE";
import { BOX_LOAD } from "./BOX_LOAD";

/** The band of each box dimension. */
export const BOX_BANDS: Readonly<
  Record<AutoMovieArchetypeBox.Dimension, IAutoMovieModelBand>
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
  load: AutoMovieArchetypeBand.of(
    "kg",
    0,
    BOX_LOAD,
    "HSE INDG143 Figure 1, a man's lift close to the body between knuckle and elbow height (https://www.hse.gov.uk/pubns/indg143.pdf)",
  ),
};
