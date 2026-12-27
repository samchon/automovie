import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { RACE_RAIL_REFERENCE } from "./RACE_RAIL_REFERENCE";
import { RACE_RAIL_UNITS } from "./RACE_RAIL_UNITS";
import { declareRaceRail } from "./declareRaceRail";

/** Declare a racecourse's inner rail. */
export function createRaceRailArchetype(
  params: AutoMovieArchetypeRaceRail.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  return declareRaceRail(
    withReference<AutoMovieArchetypeRaceRail.Dimension>(
      {
        family: "raceRail",
        units: RACE_RAIL_UNITS,
        seed,
        limits: authoredLimits<AutoMovieArchetypeRaceRail.Dimension>(
          RACE_RAIL_UNITS,
          {
            lap: "A lap runs once round the rail.",
            mass: "Weigh the complete assembly in kilograms.",
            radius: "The oval turns at both ends.",
            height: "The rail lies above the ground.",
            post: "A post is a round bar.",
            spacing: "The posts stand apart.",
          },
        ),
        fixed: params,
      },
      RACE_RAIL_REFERENCE,
    ),
    params,
  );
}
