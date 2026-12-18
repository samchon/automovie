import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLectern } from "../../models/furniture/AutoMovieArchetypeLectern";

const SAFCO: string =
  "Safco 8915 lectern specification sheet: 23 x 15 3/4 x 46 in high, the reading surface 23 in wide and 15 3/4 in deep sloping at 15 degrees (https://argo.webstaurantstore.com/documents/specsheets/328saf8915mh_specs.pdf)";

/**
 * Fixed reading width, depth, rear height and slope, with a provisional empty
 * mass interval.
 */
export const LECTERN_BANDS: Readonly<
  Record<AutoMovieArchetypeLectern.Dimension, IAutoMovieModelBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    23 * AutoMovieArchetypeUnits.INCH,
    23 * AutoMovieArchetypeUnits.INCH,
    SAFCO,
  ),
  depth: AutoMovieArchetypeBand.metres(
    15.75 * AutoMovieArchetypeUnits.INCH,
    15.75 * AutoMovieArchetypeUnits.INCH,
    SAFCO,
  ),
  height: AutoMovieArchetypeBand.metres(
    46 * AutoMovieArchetypeUnits.INCH,
    46 * AutoMovieArchetypeUnits.INCH,
    SAFCO,
  ),
  slope: AutoMovieArchetypeBand.of("degrees", 15, 15, SAFCO),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    15,
    30,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
