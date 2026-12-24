import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { quantity } from "./quantity";

/**
 * The side of the largest square inside a circle, as the clear floor of a round pot.
 *
 * @param diameter The dimension of the circle's diameter.
 * @returns The declared side.
 */
export function inscribedSquare<D extends string>(
  diameter: D,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "/",
    left: quantity(diameter),
    right: { function: "sqrt", of: 2 },
  };
}
