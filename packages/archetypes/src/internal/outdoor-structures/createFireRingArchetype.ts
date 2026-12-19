import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { FIRE_RING_BANDS } from "./FIRE_RING_BANDS";
import { FIRE_RING_UNITS } from "./FIRE_RING_UNITS";
import type { IFireRingChoices } from "./IFireRingChoices";
import { declareFireRing } from "./declareFireRing";

/** Draw and compile a campground fire ring. */
export function createFireRingArchetype(
  params: AutoMovieArchetypeFireRing.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFireRing.Affordance,
  AutoMovieArchetypeFireRing.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeFireRing.Dimension,
    IFireRingChoices
  >({
    family: "fireRing",
    units: FIRE_RING_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { campground: { bands: FIRE_RING_BANDS.campground } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFireRing(dimensions.value, params.id),
  );
}
