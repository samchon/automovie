import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePoloMallet } from "../../sport/equipment/AutoMovieArchetypePoloMallet";
import { PROVISIONAL_UNREAD_SOURCE } from "./PROVISIONAL_UNREAD_SOURCE";

/** The band of each free dimension. */
export const POLO_MALLET_BANDS: Readonly<
  Record<AutoMovieArchetypePoloMallet.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    48 * AutoMovieArchetypeUnits.INCH,
    54 * AutoMovieArchetypeUnits.INCH,
    `polo mallets are sold from 48 to 54 in by the pony's height; ${PROVISIONAL_UNREAD_SOURCE}`,
    true,
  ),
  headLength: AutoMovieArchetypeBand.metres(
    0.21,
    0.24,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
  headDiameter: AutoMovieArchetypeBand.metres(
    0.045,
    0.055,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
  gripDiameter: AutoMovieArchetypeBand.metres(
    0.025,
    0.03,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.45,
    0.6,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
};
