import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { quantity } from "./quantity";

/**
 * The part of a length along an axis that it leans from, with the sign of its side.
 *
 * @param length The dimension of the length.
 * @param angle The dimension of the angle between the length and the axis.
 * @returns The declared part.
 */
export function projected<D extends string>(
  length: D,
  angle: D,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "*",
    left: quantity(length),
    right: { function: "cos", of: quantity(angle) },
  };
}
