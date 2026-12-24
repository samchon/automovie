import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { RACE_RAIL_LAP } from "./RACE_RAIL_LAP";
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
    {
      family: "raceRail",
      units: RACE_RAIL_UNITS,
      seed,
      limits: {
        lap: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure once round the rail in metres.",
        },
        mass: {
          unit: "kg",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Weigh the complete assembly in kilograms.",
        },
        radius: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure radius in metres.",
        },
        height: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure height in metres.",
        },
        post: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure post in metres.",
        },
        spacing: {
          unit: "m",
          minimum: 0,
          open: "minimum",
          maximum: null,
          required: true,
          source: "Measure spacing in metres.",
        },
      },
      fixed: { ...params, lap: params.lap ?? RACE_RAIL_LAP },
    },
    params,
  );
}
