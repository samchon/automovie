import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { declareFieldGoal } from "./declareFieldGoal";
import { drawGoal } from "./drawGoal";

/** Draw and compile a rectangular goal. */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeFieldGoal.Dimension
> {
  const kind: AutoMovieArchetypeFieldGoal.Kind = params.kind ?? "footballGoal";
  if (!AutoMovieArchetypeFieldGoal.KINDS.includes(kind))
    return refuseArchetypeVariant(
      "goal",
      "kind",
      kind,
      AutoMovieArchetypeFieldGoal.KINDS,
    );
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawGoal<{ kind: AutoMovieArchetypeFieldGoal.Kind }>(kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFieldGoal(dimensions.value, params.id),
  );
}
