import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLariat } from "../../sport/equipment/AutoMovieArchetypeLariat";
import { PROVISIONAL_UNREAD_SOURCE } from "./PROVISIONAL_UNREAD_SOURCE";

/** The band of each free dimension. */
export const LARIAT_BANDS: Readonly<
  Record<AutoMovieArchetypeLariat.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    30 * AutoMovieArchetypeUnits.FOOT,
    35 * AutoMovieArchetypeUnits.FOOT,
    `ranch ropes are commonly sold 30 to 35 ft; ${PROVISIONAL_UNREAD_SOURCE}`,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    (5 / 16) * AutoMovieArchetypeUnits.INCH,
    (3 / 8) * AutoMovieArchetypeUnits.INCH,
    `ranch ropes 5/16 to 3/8 in; ${PROVISIONAL_UNREAD_SOURCE}`,
    true,
  ),
  loop: AutoMovieArchetypeBand.metres(
    1.2,
    2.2,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
  spoke: AutoMovieArchetypeBand.metres(
    0.9,
    1.5,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.6,
    1.2,
    PROVISIONAL_UNREAD_SOURCE,
    true,
  ),
};
