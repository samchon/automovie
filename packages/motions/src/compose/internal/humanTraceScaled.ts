import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A path point scaled in the frame's XZ plane about a pivot, its height kept.
 */
export function humanTraceScaled(
  point: IAutoMovieVector3,
  pivot: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: pivot.x + scale * (point.x - pivot.x),
    y: point.y,
    z: pivot.z + scale * (point.z - pivot.z),
  };
}
