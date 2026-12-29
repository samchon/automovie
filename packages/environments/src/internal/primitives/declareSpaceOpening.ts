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
  const cut: readonly (readonly [number, number])[] =
    input.cut !== undefined
      ? input.cut
      : rectangularCut(input.width, input.height);
  return {
    path: input.path,
    use: asPartUse(input.use),
    mount: input.mount,
    cut,
    ...(input.passage === undefined ? {} : { passage: input.passage }),
    controls: input.controls,
    ...(input.location === undefined ? {} : { location: input.location }),
  };
}

function rectangularCut(
  width: number,
  height: number,
): readonly (readonly [number, number])[] {
  const halfWidth: number = width / 2;
  return [
    [-halfWidth, 0],
    [halfWidth, 0],
    [halfWidth, height],
    [-halfWidth, height],
  ];
}
