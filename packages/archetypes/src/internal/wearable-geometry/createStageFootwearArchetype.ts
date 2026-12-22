import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { declareStageFootwear } from "./declareStageFootwear";

type Dimension = AutoMovieArchetypeStageFootwear.Dimension;

/** Declare an open stage shoe or sock. */
export function createStageFootwearArchetype(
  params: AutoMovieArchetypeStageFootwear.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFootwear.Affordance,
  Dimension
> {
  return declareStageFootwear(
    params.kind,
    {
      family: "stageFootwear",
      units: { length: "m", width: "m", height: "m", mass: "kg" },
      seed,
      fixed: params,
      limits: {
        length: authoredLimit(
          "m",
          "Supply clear footwear cavity length in metres.",
        ),
        width: authoredLimit(
          "m",
          "Supply clear footwear cavity width in metres.",
        ),
        height: authoredLimit(
          "m",
          "Supply footwear wall height above the sole in metres.",
        ),
        mass: authoredLimit("kg", "Supply the weighed footwear in kilograms."),
      },
      choices: { kind: { value: params.kind, options: { shoe: {}, sock: {} } } },
    },
    params.location,
    params.id,
  );
}
