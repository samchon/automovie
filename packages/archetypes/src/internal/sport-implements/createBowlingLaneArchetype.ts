import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBowlingLane } from "../../models/sport/court/AutoMovieArchetypeBowlingLane";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { BOWLING_LANE_REFERENCE } from "./BOWLING_LANE_REFERENCE";
import { BOWLING_LANE_UNITS } from "./BOWLING_LANE_UNITS";
import { declareBowlingLane } from "./declareBowlingLane";

/** Declare a bowling lane. */
export function createBowlingLaneArchetype(
  params: AutoMovieArchetypeBowlingLane.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBowlingLane.Affordance,
  Dimension
> {
  return declareBowlingLane(
    withReference<Dimension>(
      {
        family: "bowlingLane",
        units: BOWLING_LANE_UNITS,
        seed,
        fixed: params,
        bands: {
          width: AutoMovieArchetypeBand.metres(
            41 * AutoMovieArchetypeUnits.INCH,
            42 * AutoMovieArchetypeUnits.INCH,
            {
              type: "document",
              title: "USBC Equipment Specifications",
              place: "the width of a lane",
              reads: "41.5 ± 0.5 in",
            },
          ),
        },
        limits: authoredLimits<Dimension>(BOWLING_LANE_UNITS, {
          mass: "Weigh the complete assembly in kilograms.",
        }),
      },
      BOWLING_LANE_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeBowlingLane.Dimension;
