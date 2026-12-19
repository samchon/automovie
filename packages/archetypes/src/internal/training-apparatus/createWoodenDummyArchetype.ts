import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { WOODEN_DUMMY_BANDS } from "./WOODEN_DUMMY_BANDS";
import { WOODEN_DUMMY_UNITS } from "./WOODEN_DUMMY_UNITS";
import { declareWoodenDummy } from "./declareWoodenDummy";

/** Draw and compile a wing chun wooden dummy. */
export function createWoodenDummyArchetype(
  params: AutoMovieArchetypeWoodenDummy.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWoodenDummy.Affordance,
  AutoMovieArchetypeWoodenDummy.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "woodenDummy",
    units: WOODEN_DUMMY_UNITS,
    seed,
    fixed: params,
    bands: WOODEN_DUMMY_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWoodenDummy(dimensions.value, params.id),
  );
}
