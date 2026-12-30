import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { withReference } from "../authored-measures/withReference";
import { RACE_RAIL_LIMITS } from "./RACE_RAIL_LIMITS";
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
        limits: RACE_RAIL_LIMITS,
        fixed: params,
      },
      RACE_RAIL_REFERENCE,
    ),
    params,
  );
}
