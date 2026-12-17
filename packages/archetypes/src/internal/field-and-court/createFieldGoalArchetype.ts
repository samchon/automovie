import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFieldGoal } from "../../sport/field/AutoMovieArchetypeFieldGoal";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { declareFieldGoal } from "./declareFieldGoal";

/** Draw and compile a rectangular goal. */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeFieldGoal.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGoal.Dimension,
    { kind: AutoMovieArchetypeFieldGoal.Kind }
  >({
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "footballGoal",
        options: {
          footballGoal: { bands: GOAL_BANDS.footballGoal },
          fieldHockeyGoal: { bands: GOAL_BANDS.fieldHockeyGoal },
          iceHockeyGoal: { bands: GOAL_BANDS.iceHockeyGoal },
          lacrosseGoal: { bands: GOAL_BANDS.lacrosseGoal },
          handballGoal: { bands: GOAL_BANDS.handballGoal },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFieldGoal(dimensions.value, params.id),
  );
}
