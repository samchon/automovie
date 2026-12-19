import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { GROOMING_BRUSH_BANDS } from "./GROOMING_BRUSH_BANDS";
import { GROOMING_BRUSH_UNITS } from "./GROOMING_BRUSH_UNITS";
import { declareGroomingBrush } from "./declareGroomingBrush";

/** Compile a horse's body brush. */
export function createGroomingBrushArchetype(
  params: AutoMovieArchetypeGroomingBrush.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGroomingBrush.Affordance,
  AutoMovieArchetypeGroomingBrush.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeGroomingBrush.Dimension>({
      family: "groomingBrush",
      units: GROOMING_BRUSH_UNITS,
      seed,
      fixed: { ...params },
      bands: GROOMING_BRUSH_BANDS,
    });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareGroomingBrush(dimensions.value, params.id),
  );
}
