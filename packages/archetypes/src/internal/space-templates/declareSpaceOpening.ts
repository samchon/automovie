import type { IAutoMoviePartOpening } from "@automovie/interface";

import type { AutoMovieArchetypeSpace } from "../../environments/AutoMovieArchetypeSpace";
import { asPartUse } from "./asPartUse";

/**
 * Declare a wall-opening installation targeting a bare layout opening.
 *
 * Accepts either explicit wall-plane `[x, y]` rim vertices in `cut` or rectangular
 * `{ width, height, sill? }` dimensions centered horizontally at `x = 0`.
 */
export function declareSpaceOpening(
  input: AutoMovieArchetypeSpace.IOpeningProps,
): IAutoMoviePartOpening {
  const cut: readonly (readonly [number, number])[] =
    input.cut !== undefined
      ? input.cut
      : rectangularCut(input.width, input.height, input.sill ?? 0);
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
  sill: number,
): readonly (readonly [number, number])[] {
  const halfWidth: number = width / 2;
  return [
    [-halfWidth, sill],
    [halfWidth, sill],
    [halfWidth, sill + height],
    [-halfWidth, sill + height],
  ];
}
