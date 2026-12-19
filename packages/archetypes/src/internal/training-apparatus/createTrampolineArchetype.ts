import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { TRAMPOLINE_BANDS } from "./TRAMPOLINE_BANDS";
import { TRAMPOLINE_UNITS } from "./TRAMPOLINE_UNITS";
import { declareTrampoline } from "./declareTrampoline";

/** Draw and compile a trampoline. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "trampoline",
    units: TRAMPOLINE_UNITS,
    seed,
    fixed: params,
    bands: TRAMPOLINE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTrampoline(dimensions.value, params.id),
  );
}
