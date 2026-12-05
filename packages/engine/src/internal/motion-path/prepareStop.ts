import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import type { IStop } from "./IStop";

export function prepareStop(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
): (distance: number) => IStop {
  return (distance: number): IStop => ({
    distance,
    point: sampleAt(distance).point,
  });
}
