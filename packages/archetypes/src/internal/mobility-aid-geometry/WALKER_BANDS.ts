import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { WALKER_SOURCE } from "./WALKER_SOURCE";
import { WALKER_TUBE_SOURCE } from "./WALKER_TUBE_SOURCE";

/**
 * The band of each of a walker's free dimensions; its height is its model's
 * own handle height range, `WALKER_HANDLE_HEIGHTS`.
 */
export const WALKER_BANDS: Readonly<
  Record<"width" | "depth" | "diameter", IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    24 * AutoMovieArchetypeUnits.INCH,
    24 * AutoMovieArchetypeUnits.INCH,
    WALKER_SOURCE,
  ),
  depth: AutoMovieArchetypeBand.metres(
    18 * AutoMovieArchetypeUnits.INCH,
    18 * AutoMovieArchetypeUnits.INCH,
    WALKER_SOURCE,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(0.03, 0.04, WALKER_TUBE_SOURCE, true),
};
