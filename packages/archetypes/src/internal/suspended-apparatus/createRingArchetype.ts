import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { RING_BANDS } from "./RING_BANDS";
import { RING_UNITS } from "./RING_UNITS";
import { declareRing } from "./declareRing";

/** Draw and compile a boxing or kickboxing ring. */
export function createRingArchetype(
  params: AutoMovieArchetypeRing.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "ring",
    units: RING_UNITS,
    seed,
    fixed: params,
    bands: RING_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareRing(dimensions.value, params.id));
}
