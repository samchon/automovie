import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { RUNNER_SLED_MODELS } from "./RUNNER_SLED_MODELS";
import { RUNNER_SLED_UNITS } from "./RUNNER_SLED_UNITS";
import { declareRunnerSled } from "./declareRunnerSled";

/** Declare a steel-runner sled. */
export function createRunnerSledArchetype(
  params: AutoMovieArchetypeRunnerSled.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRunnerSled.Affordance,
  AutoMovieArchetypeRunnerSled.Dimension
> {
  const models = RUNNER_SLED_MODELS;
  return declareRunnerSled({
    family: "runnerSled",
    units: RUNNER_SLED_UNITS,
    seed,
    choices: {
      model: {
        value: params.model,
        options: {
          flexibleFlyer54: { figures: models.flexibleFlyer54 },
          flexibleFlyer48: { figures: models.flexibleFlyer48 },
          flexibleFlyer60: { figures: models.flexibleFlyer60 },
        },
      },
    },
  }, params);
}
