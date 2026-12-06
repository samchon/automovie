import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the signed turn of a rotation about a rig axis.
 *
 * @param axis The unit axis; none reads every turn as 0.
 * @returns The turn, degrees, of a rotation's shortest arc about the axis,
 *   signed by the axis, 0 for a rotation within `1e-9` of rest.
 */
export function prepareAbout(
  axis: IAutoMovieVector3 | undefined,
): (q: IAutoMovieQuaternion) => number {
  if (axis === undefined) return (): number => 0;
  return (q: IAutoMovieQuaternion): number => {
    const n: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(q);
    const sign: number = n.w < 0 ? -1 : 1;
    const sine: number = Math.hypot(n.x, n.y, n.z);
    return sine < 1e-9
      ? 0
      : ((AutoMovieEngineVector3.dot(n, axis) * sign) / sine) *
          ((2 * Math.atan2(sine, Math.abs(n.w)) * 180) / Math.PI);
  };
}
