import type {
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFormationFrame } from "./prepareFormationFrame";

export function prepareTransformFormationPoints(
  anchor: IAutoMovieVector3,
  baseFacingDeg: number,
): (motion: IAutoMovieFormationMotionState) =>
  (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const frame = prepareFormationFrame(anchor, baseFacingDeg);
  return (motion) => {
    const { point } = frame.at(motion);
    return (world) => point(frame.local(world));
  };
}
