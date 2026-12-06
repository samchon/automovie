import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The release velocity whose parabola under gravity passes through `target`
 * `t` seconds after leaving `point`.
 */
export function ballistic(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  return {
    x: (target.x - point.x) / t,
    y: (target.y - point.y + 0.5 * AutoMovieEngineGravity.STANDARD * t * t) / t,
    z: (target.z - point.z) / t,
  };
}
