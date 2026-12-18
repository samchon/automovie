import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const AMSEC: string =
  'AMSEC 2022 gun safe catalog, BFX6030: outside 59 1/4" x 30" x 26", "Door Clearance 51 3/4" x 22 5/16"", "Door Thickness 4 3/4"", 1,081 lb (https://s3.amazonaws.com/s3-absupply-net/pdf/amsec/amsec-gs-catalog-2022.pdf)';

/**
 * Fixed outside dimensions, door opening, slab thickness and mass from the
 * BFX6030 catalogue record.
 */
export const SAFE_BANDS: Readonly<
  Record<AutoMovieArchetypeSafe.Dimension, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(59.25 * INCH, 59.25 * INCH, AMSEC),
  width: AutoMovieArchetypeBand.metres(30 * INCH, 30 * INCH, AMSEC),
  depth: AutoMovieArchetypeBand.metres(26 * INCH, 26 * INCH, AMSEC),
  clearHeight: AutoMovieArchetypeBand.metres(
    51.75 * INCH,
    51.75 * INCH,
    AMSEC,
  ),
  clearWidth: AutoMovieArchetypeBand.metres(
    (22 + 5 / 16) * INCH,
    (22 + 5 / 16) * INCH,
    AMSEC,
  ),
  door: AutoMovieArchetypeBand.metres(4.75 * INCH, 4.75 * INCH, AMSEC),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1081 * AutoMovieArchetypeUnits.POUND,
    1081 * AutoMovieArchetypeUnits.POUND,
    AMSEC,
  ),
};
