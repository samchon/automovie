import type { IAutoMovieConstructionSplitSeam } from "@automovie/interface";

export function profileKnotFromValley([alongMm, depthMm]: readonly [
  number,
  number,
]): IAutoMovieConstructionSplitSeam.IProfileKnotMm {
  return { alongMm, depthMm };
}
