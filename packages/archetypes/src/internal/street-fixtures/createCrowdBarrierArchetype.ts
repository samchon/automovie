import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { declareCrowdBarrier } from "./declareCrowdBarrier";

/** Draw and compile a steel crowd barrier. */
export function createCrowdBarrierArchetype(
  params: AutoMovieArchetypeCrowdBarrier.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCrowdBarrier.Affordance,
  AutoMovieArchetypeCrowdBarrier.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCrowdBarrier.Dimension,
    object
  >({
    family: "obstacle",
    units: { length: "m", height: "m", tube: "m", spacing: "m", mass: "kg" },
    seed,
    fixed: params,
    bands: OBSTACLE_BANDS.crowdBarrier,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCrowdBarrier(dimensions.value, params.id),
  );
}
