import type {
  IAutoMovieBuiltPopulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boxCorners } from "../vectors/vector3/boxCorners";

/*
 * The eight corners of one model-local box, duplicates included when flat.
 */
export function prototypeBoxCorners(
  bounds: IAutoMovieBuiltPopulation["prototypeBounds"],
): IAutoMovieVector3[] {
  return boxCorners(bounds.min, bounds.max);
}
