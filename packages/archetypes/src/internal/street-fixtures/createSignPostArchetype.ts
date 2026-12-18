import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareSignPost } from "./declareSignPost";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile a STOP sign on its post. */
export function createSignPostArchetype(
  params: AutoMovieArchetypeSignPost.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSignPost.Affordance,
  AutoMovieArchetypeSignPost.Dimension
> {
  const dimensions = drawStreetFixture({ ...params, kind: "signPost" }, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSignPost(dimensions.value, params.id),
  );
}
