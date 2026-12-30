import type { IAutoMoviePartPlacement } from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "../../primitives/AutoMovieEnvironmentFixture";
import { asPartUse } from "./asPartUse";

export function declarePlacementSet(
  { pieces }: AutoMovieEnvironmentFixture.IPlacementSet,
): readonly IAutoMoviePartPlacement[] {
  return pieces.map(({ part, ...place }) => ({
    ...place,
    use: asPartUse(part),
  }));
}
