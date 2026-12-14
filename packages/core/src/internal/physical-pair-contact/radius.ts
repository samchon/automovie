import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { round } from "./round";

/*
 * The ball radius a shape is swept by; zero for a polytope.
 */
export function radius(shape: IAutoMoviePhysicalShape): number {
  return round(shape) ? shape.radius : 0;
}
