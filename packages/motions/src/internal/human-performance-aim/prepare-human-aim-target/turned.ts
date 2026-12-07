import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A performer-frame vector in the world: x left, y up, z forward.
 */
export function turned(
  forward: IAutoMovieVector3,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(left, v.x), {
      x: 0,
      y: v.y,
      z: 0,
    }),
    AutoMovieEngineVector3.scale(forward, v.z),
  );
}
