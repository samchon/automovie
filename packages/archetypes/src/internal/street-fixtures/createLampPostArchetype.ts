import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareLampPost } from "./declareLampPost";
import { drawStreetFixture } from "./drawStreetFixture";

/** Draw and compile a lamp post. */
export function createLampPostArchetype(
  params: AutoMovieArchetypeLampPost.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeLampPost.Dimension
> {
  const dimensions = drawStreetFixture({ ...params, kind: "lampPost" }, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLampPost(dimensions.value, params.id),
  );
}
