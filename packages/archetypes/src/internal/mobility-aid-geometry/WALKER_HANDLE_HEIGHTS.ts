import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * Each walker model's own handle height range, metres: the sheet's 32 to 39
 * in for the adult and 25 to 32.25 in for the junior.
 */
export const WALKER_HANDLE_HEIGHTS: Readonly<
  Partial<
    Record<AutoMovieArchetypeMobilityAid.Model, IAutoMovieArchetypeBand>
  >
> = {
  adult: AutoMovieArchetypeBand.metres(
    32 * AutoMovieArchetypeUnits.INCH,
    39 * AutoMovieArchetypeUnits.INCH,
    `${WALKER_SOURCE}: the adult handle heights`,
  ),
  junior: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    32.25 * AutoMovieArchetypeUnits.INCH,
    `${WALKER_SOURCE}: the junior handle heights`,
  ),
};
