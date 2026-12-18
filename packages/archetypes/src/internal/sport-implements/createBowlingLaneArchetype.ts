import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { declareBowlingLane } from "./declareBowlingLane";

/** Draw and compile a ten-pin bowling lane. */
export function createBowlingLaneArchetype(
  params: AutoMovieArchetypeBowlingLane.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBowlingLane.Affordance,
  "width"
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<"width">({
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBowlingLane(dimensions.value, params.id),
  );
}
