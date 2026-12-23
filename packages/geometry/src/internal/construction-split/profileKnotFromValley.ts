import type {
  IAutoMovieConstructionSplitSeam,
} from "../../geometry/construction/IAutoMovieConstructionSplitSeam";


export function profileKnotFromValley([alongMm, depthMm]: readonly [
  number,
  number,
]): IAutoMovieConstructionSplitSeam.IProfileKnotMm {
  return { alongMm, depthMm };
}
