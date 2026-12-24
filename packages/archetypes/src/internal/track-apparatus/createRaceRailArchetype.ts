import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RACE_RAIL_UNITS } from "./RACE_RAIL_UNITS";
import { declareRaceRail } from "./declareRaceRail";

/**
 * A lap of the rail, metres: one mile, the main track of Churchill Downs
 * (https://en.wikipedia.org/wiki/Churchill_Downs).
 */
const RACE_RAIL_LAP: number = 1609.344;

/** Declare a racecourse's inner rail. */
export function createRaceRailArchetype(
  params: AutoMovieArchetypeRaceRail.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  return declareRaceRail(
    {
      family: "raceRail",
      units: RACE_RAIL_UNITS,
      seed,
      limits: authoredLimits<AutoMovieArchetypeRaceRail.Dimension>(RACE_RAIL_UNITS, {
        lap: "A lap runs once round the rail.",
        mass: "Weigh the complete assembly in kilograms.",
        radius: "The oval turns at both ends.",
        height: "The rail lies above the ground.",
        post: "A post is a round bar.",
        spacing: "The posts stand apart.",
      }),
      fixed: { ...params, lap: params.lap ?? RACE_RAIL_LAP },
    },
    params,
  );
}
