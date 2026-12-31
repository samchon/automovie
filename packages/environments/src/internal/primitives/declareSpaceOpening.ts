import type { AutoMovieEnvironmentSite } from "../../primitives/AutoMovieEnvironmentSite";
import type { IAutoMoviePartOpening } from "@automovie/interface";

import { asPartUse } from "./asPartUse";

/**
 * Declare a wall-opening installation targeting a bare layout opening.
 *
 * Accepts either explicit wall-plane `[x, y]` rim vertices in `cut` or rectangular
 * `{ width, height }` dimensions that stand on the opening's foot, centered at `x = 0`.
 */
export function declareSpaceOpening(
  input: AutoMovieEnvironmentSite.IOpeningProps,
): IAutoMoviePartOpening {
  return {
    path: input.path,
    use: asPartUse(input.use),
    mount: input.mount,
    cut: input.cut !== undefined
      ? input.cut
      : { type: "rectangle", width: input.width, height: input.height },
    ...(input.passage === undefined ? {} : { passage: input.passage }),
    controls: input.controls,
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}
