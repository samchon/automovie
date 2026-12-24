import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";
import { declareSignPost } from "./declareSignPost";
import { drawStreetFixture } from "./drawStreetFixture";

/** Declare a STOP sign on its post. */
export function createSignPostArchetype(
  params: AutoMovieArchetypeSignPost.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSignPost.Affordance,
  AutoMovieArchetypeStreetFixture.Dimension
> {
  return declareSignPost(
    drawStreetFixture({ ...params, kind: "signPost" }, seed),
    params,
  );
}
