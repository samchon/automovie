import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { declareJerseyBarrier } from "./declareJerseyBarrier";

/** Draw and compile a concrete road barrier. */
export function createJerseyBarrierArchetype(
  params: AutoMovieArchetypeJerseyBarrier.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeJerseyBarrier.Affordance,
  AutoMovieArchetypeJerseyBarrier.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeJerseyBarrier.Dimension,
    object
  >({
    family: "obstacle",
    units: {
      length: "m",
      height: "m",
      width: "m",
      top: "m",
      curb: "m",
      lowerFace: "m",
      massPerMetre: "kg",
    },
    seed,
    fixed: params,
    bands: OBSTACLE_BANDS.jerseyBarrier,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareJerseyBarrier(dimensions.value, params.id),
  );
}
