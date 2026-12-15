import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IStop } from "./IStop";

export function prepareStop(
  sampleAt: (distance: number) => AutoMovieCoreMotionPath.ISample,
): (distance: number) => IStop {
  return (distance: number): IStop => ({
    distance,
    point: sampleAt(distance).point,
  });
}
