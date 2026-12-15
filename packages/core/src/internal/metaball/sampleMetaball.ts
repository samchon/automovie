import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { AutoMovieCoreMetaball } from "../../geometry/surface/AutoMovieCoreMetaball";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";

/** Return independent gradient and normal buffers for a full field query. */
export function sampleMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
): AutoMovieCoreMetaball.ISample {
  const gradient: AutoMovieVector3Tuple = [0, 0, 0];
  const density: number = evaluateMetaball(root, point, gradient);
  const [gx, gy, gz]: AutoMovieVector3Tuple = gradient;
  const length: number = Math.hypot(gx, gy, gz);
  return {
    density,
    gradient,
    normal: length === 0 ? null : [-gx / length, -gy / length, -gz / length],
    stationaryThreshold: length === 0 && density === 1,
  };
}
