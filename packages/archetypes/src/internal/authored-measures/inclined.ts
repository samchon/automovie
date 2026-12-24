import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { quantity } from "./quantity";

/**
 * The length of a sloped piece over its level run.
 *
 * @param run The dimension of the level run.
 * @param angle The dimension of the slope from level, inside a quarter turn.
 * @returns The declared length.
 */
export function inclined<D extends string>(
  run: D,
  angle: D,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "/",
    left: quantity(run),
    right: { function: "cos", of: quantity(angle) },
  };
}
