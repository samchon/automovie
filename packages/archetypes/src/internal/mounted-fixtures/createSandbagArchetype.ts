import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { declareSandbag } from "./declareSandbag";

/** Draw and compile a filled sandbag. */
export function createSandbagArchetype(
  params: AutoMovieArchetypeSandbag.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSandbag.Affordance,
  AutoMovieArchetypeSandbag.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSandbag.Dimension,
    object
  >({
    family: "obstacle",
    units: { length: "m", height: "m", width: "m", mass: "kg" },
    seed,
    fixed: params,
    bands: OBSTACLE_BANDS.sandbag,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSandbag(dimensions.value, params.id),
  );
}
