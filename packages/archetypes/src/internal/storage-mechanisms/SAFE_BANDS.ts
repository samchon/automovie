import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSafe } from "../../furniture/AutoMovieArchetypeSafe";
import { SAFE_AMSEC } from "./SAFE_AMSEC";

/**
 * Fixed outside dimensions, door opening, slab thickness and mass from the
 * BFX6030 catalogue record.
 */
export const SAFE_BANDS: Readonly<Record<AutoMovieArchetypeSafe.Dimension, IAutoMovieArchetypeBand>> = {
  height: AutoMovieArchetypeBand.metres(
    59.25 * AutoMovieArchetypeUnits.INCH,
    59.25 * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  width: AutoMovieArchetypeBand.metres(
    30 * AutoMovieArchetypeUnits.INCH,
    30 * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  depth: AutoMovieArchetypeBand.metres(
    26 * AutoMovieArchetypeUnits.INCH,
    26 * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  clearHeight: AutoMovieArchetypeBand.metres(
    51.75 * AutoMovieArchetypeUnits.INCH,
    51.75 * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  clearWidth: AutoMovieArchetypeBand.metres(
    (22 + 5 / 16) * AutoMovieArchetypeUnits.INCH,
    (22 + 5 / 16) * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  door: AutoMovieArchetypeBand.metres(
    4.75 * AutoMovieArchetypeUnits.INCH,
    4.75 * AutoMovieArchetypeUnits.INCH,
    SAFE_AMSEC,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    1081 * AutoMovieArchetypeUnits.POUND,
    1081 * AutoMovieArchetypeUnits.POUND,
    SAFE_AMSEC,
  ),
};
