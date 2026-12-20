import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { declareBowlingLane } from "./declareBowlingLane";

/** Declare a ten-pin bowling lane. */
export function createBowlingLaneArchetype(
  params: AutoMovieArchetypeBowlingLane.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBowlingLane.Affordance,
  "width"
> {
  return declareBowlingLane({
    family: "bowlingLane",
    units: { width: "m" },
    seed,
    bands: {
      width: AutoMovieArchetypeBand.metres(
        41 * AutoMovieArchetypeUnits.INCH,
        42 * AutoMovieArchetypeUnits.INCH,
        "USBC Equipment Specifications, lane width 41.5 ± 0.5 in",
      ),
    },
  }, params);
}
