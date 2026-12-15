import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { of } from "./of";

/** Create a transform with zero translation, identity rotation and unit scale. */
export function identity(): IAutoMovieTransform {
  return of({ x: 0, y: 0, z: 0 }, AutoMovieCoreQuaternion.identity());
}
