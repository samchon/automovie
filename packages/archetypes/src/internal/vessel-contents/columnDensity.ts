import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/** Density of a stated mass that stands as a round column of this radius and height. */
export function columnDensity<D extends string>(
  mass: Quantity<D>,
  radius: Quantity<D>,
  height: Quantity<D>,
): IAutoMovieModelDeclaration.IArithmetic<D> {
  return {
    operator: "/",
    left: mass,
    right: scaled<D>(Math.PI, {
      operator: "*",
      left: { operator: "*", left: radius, right: radius },
      right: height,
    }),
  };
}

type Quantity<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
