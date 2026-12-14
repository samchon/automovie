import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../../reference-frames/UP";

/** The authored surface's outward +Y in the prop frame. */
export function outward(site: IAutoMovieAffordance): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, UP);
}
