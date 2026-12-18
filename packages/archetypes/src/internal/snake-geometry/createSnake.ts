import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { SNAKE_BANDS } from "./SNAKE_BANDS";
import { SNAKE_UNITS } from "./SNAKE_UNITS";
import { declareSnake } from "./declareSnake";

/** Draw and compile the straight snake on its chain of hinges. */
export function createSnake(
  params: AutoMovieArchetypeSnake.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSnake.Affordance,
  AutoMovieArchetypeSnake.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "snake",
    units: SNAKE_UNITS,
    seed,
    fixed: params,
    bands: SNAKE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSnake(dimensions.value, params.id));
}
