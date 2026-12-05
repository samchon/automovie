import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { UP as PREPARE_HUMAN_FASTEN_GEOMETRY_UP } from "./UP";

/** The authored surface's outward +Y in the prop frame. */
export function outward(site: IAutoMovieAffordance): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, PREPARE_HUMAN_FASTEN_GEOMETRY_UP);
}
