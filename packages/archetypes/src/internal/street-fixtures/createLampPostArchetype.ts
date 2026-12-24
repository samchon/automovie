import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { declareLampPost } from "./declareLampPost";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare a lamp post. */
export function createLampPostArchetype(
  params: AutoMovieArchetypeLampPost.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLampPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return declareLampPost(
    drawStreetFixture({ ...params, kind: "lampPost" }, seed),
    params,
  );
}
