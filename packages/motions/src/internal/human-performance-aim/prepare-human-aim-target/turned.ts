import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A performer-frame vector in the world: x left, y up, z forward.
 */
export function turned(
  forward: IAutoMovieVector3,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  return AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.add(AutoMovieCoreVector3.scale(left, v.x), {
      x: 0,
      y: v.y,
      z: 0,
    }),
    AutoMovieCoreVector3.scale(forward, v.z),
  );
}
