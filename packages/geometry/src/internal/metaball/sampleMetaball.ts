import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { AutoMovieGeometryMetaball } from "../../geometry/surface/AutoMovieGeometryMetaball";
import { unit } from "../vectors/tuple3/unit";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";

/** Return independent gradient and normal buffers for a full field query. */
export function sampleMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
): AutoMovieGeometryMetaball.ISample {
  const gradient: AutoMovieVector3Tuple = [0, 0, 0];
  let direction: AutoMovieVector3Tuple = gradient;
  const density: number = evaluateMetaball(root, point, gradient, undefined, (scaled): void => {
    direction = scaled;
  });
  const normal: AutoMovieVector3Tuple | null = unit(direction);
  if (normal !== null) {
    normal[0] = -normal[0];
    normal[1] = -normal[1];
    normal[2] = -normal[2];
  }
  return {
    density,
    gradient,
    normal,
    stationaryThreshold: normal === null && density === 1,
  };
}
