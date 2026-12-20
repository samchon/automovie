import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { declareRaceRail } from "./declareRaceRail";

/** Declare a racecourse's inner rail. */
export function createRaceRailArchetype(
  params: AutoMovieArchetypeRaceRail.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  return declareRaceRail({
      family: "raceRail",
      units: AutoMovieArchetypeRaceRail.UNITS,
      seed,
      limits: {
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
        radius: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure radius in metres." },
        height: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure height in metres." },
        post: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure post in metres." },
        spacing: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure spacing in metres." },
      },
      fixed: params,
    }, params);
}
