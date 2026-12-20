import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import { declareStageFootwear } from "./declareStageFootwear";

type Dimension = AutoMovieArchetypeStageFootwear.Dimension;

function limit(source: string): IAutoMovieModelLimit<Dimension> {
  return {
    minimum: 0,
    maximum: null,
    open: "minimum",
    required: true,
    unit: "m",
    source,
  };
}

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
      units: { length: "m", width: "m", height: "m" },
      seed,
      fixed: params,
      limits: {
        length: limit("Supply clear footwear cavity length in metres."),
        width: limit("Supply clear footwear cavity width in metres."),
        height: limit("Supply footwear wall height above the sole in metres."),
      },
      choices: { kind: { value: params.kind, options: { shoe: {}, sock: {} } } },
    },
    params.location,
    params.id,
  );
}
