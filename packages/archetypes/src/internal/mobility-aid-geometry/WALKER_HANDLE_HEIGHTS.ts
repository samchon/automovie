import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { noted } from "../authored-measures/noted";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * Each walker model's own handle height range, metres: the sheet's 32 to 39
 * in for the adult and 25 to 32.25 in for the junior.
 */
export const WALKER_HANDLE_HEIGHTS: Readonly<
  Record<AutoMovieArchetypeMobilityAid.Model, IAutoMovieModelBand>
> = {
  adult: AutoMovieArchetypeBand.metres(
    32 * AutoMovieArchetypeUnits.INCH,
    39 * AutoMovieArchetypeUnits.INCH,
    noted(WALKER_SOURCE, "the adult handle heights"),
  ),
  junior: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    32.25 * AutoMovieArchetypeUnits.INCH,
    noted(WALKER_SOURCE, "the junior handle heights"),
  ),
};
