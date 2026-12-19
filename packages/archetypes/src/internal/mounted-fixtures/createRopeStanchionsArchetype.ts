import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { declareRopeStanchions } from "./declareRopeStanchions";

/** Draw and compile two stanchions with a rope between them. */
export function createRopeStanchionsArchetype(
  params: AutoMovieArchetypeRopeStanchions.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRopeStanchions.Affordance,
  AutoMovieArchetypeRopeStanchions.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRopeStanchions.Dimension,
    object
  >({
    family: "obstacle",
    units: {
      length: "m",
      height: "m",
      post: "m",
      base: "m",
      ropeDiameter: "m",
      mass: "kg",
    },
    seed,
    fixed: params,
    bands: OBSTACLE_BANDS.ropeAndPosts,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRopeStanchions(dimensions.value, params.id),
  );
}
