import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { RUNNER_SLED_MODELS } from "./RUNNER_SLED_MODELS";
import { RUNNER_SLED_UNITS } from "./RUNNER_SLED_UNITS";
import { declareRunnerSled } from "./declareRunnerSled";

/** Choose and compile a steel-runner sled. */
export function createRunnerSledArchetype(
  params: AutoMovieArchetypeRunnerSled.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRunnerSled.Affordance,
  AutoMovieArchetypeRunnerSled.Dimension
> {
  const models = RUNNER_SLED_MODELS;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRunnerSled.Dimension,
    { model: AutoMovieArchetypeRunnerSled.Model }
  >({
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRunnerSled(dimensions.value, params.id),
  );
}
