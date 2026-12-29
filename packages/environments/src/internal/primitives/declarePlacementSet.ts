import type { IAutoMoviePartPlacement } from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";

export function declarePlacementSet(
  { pieces }: AutoMovieEnvironmentFixture.IPlacementSet,
): readonly IAutoMoviePartPlacement[] {
  return pieces.map(({ part, ...place }) => ({
    ...place,
    use: "part" in part ? part : { part },
  }));
}
