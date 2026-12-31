import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "./scaled";
import { sum } from "./sum";

/**
 * The share that one authored measurement is of another of the same unit.
 *
 * @param left The measurement divided.
 * @param right The measurement it is divided by.
 * @returns The declared quotient, a plain share also where only one of them names its unit.
 */
export function quotient<D extends string>(
  left: IAutoMovieModelDeclaration.IBind<number, D>,
  right: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  // A bare number divides as a ratio, and takes the unit of what it is added to.
  return {
    operator: "/",
    left: sum<D>(left, scaled(0, right)),
    right: sum<D>(right, scaled(0, left)),
  };
}
