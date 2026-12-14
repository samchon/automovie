import type {
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFormationFrame } from "./prepareFormationFrame";

export function prepareTransformFormationPoint(
  point: IAutoMovieVector3,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (motion: IAutoMovieFormationMotionState) => IAutoMovieVector3 {
  const read = prepareFormationFrame(anchor, baseFacingDeg);
  const local = read.local(point);
  return (motion): IAutoMovieVector3 => read.at(motion).point(local);
}
