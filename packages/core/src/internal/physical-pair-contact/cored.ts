import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { round } from "./round";

/*
 * A shape's core: a round shape without its ball, whose support is its centre
 * or its axis end (`physicalShapeSupport`); a polytope as it is.
 */
export function cored(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  return round(shape) ? { ...shape, radius: 0 } : shape;
}
