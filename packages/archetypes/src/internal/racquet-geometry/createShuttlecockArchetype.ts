import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeShuttlecock } from "../../sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_BANDS } from "./SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_UNITS } from "./SHUTTLECOCK_UNITS";
import { declareShuttlecock } from "./declareShuttlecock";

/** Draw and compile a feathered badminton shuttlecock. */
export function createShuttlecockArchetype(
  params: AutoMovieArchetypeShuttlecock.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "shuttlecock",
    units: SHUTTLECOCK_UNITS,
    seed,
    fixed: params,
    bands: SHUTTLECOCK_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareShuttlecock(dimensions.value, params.id),
  );
}
