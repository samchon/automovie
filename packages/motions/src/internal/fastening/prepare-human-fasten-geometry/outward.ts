import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../../reference-frames/UP";

/** The authored surface's outward +Y in the prop frame. */
export function outward(site: IAutoMovieAffordance): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, UP);
}
