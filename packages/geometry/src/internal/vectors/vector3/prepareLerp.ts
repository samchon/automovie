import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Snapshot a segment and return its linear interpolator.
 *
 * Later edits of `from` and `to` do not reach the interpolator. A ratio outside
 * [0, 1] extrapolates, and each call returns a fresh vector.
 */
export function prepareLerp(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (ratio: number) => IAutoMovieVector3 {
  const x0: number = from.x;
  const y0: number = from.y;
  const z0: number = from.z;
  const x1: number = to.x;
  const y1: number = to.y;
  const z1: number = to.z;
  const dx: number = x1 - x0;
  const dy: number = y1 - y0;
  const dz: number = z1 - z0;
  const convexX: boolean = Math.abs(dx) === Infinity;
  const convexY: boolean = Math.abs(dy) === Infinity;
  const convexZ: boolean = Math.abs(dz) === Infinity;
  return (ratio: number): IAutoMovieVector3 => {
    if (ratio === 0) return { x: x0, y: y0, z: z0 };
    if (ratio === 1) return { x: x1, y: y1, z: z1 };
    const rest: number = 1 - ratio;
    return {
      x: convexX ? rest * x0 + ratio * x1 : x0 + dx * ratio,
      y: convexY ? rest * y0 + ratio * y1 : y0 + dy * ratio,
      z: convexZ ? rest * z0 + ratio * z1 : z0 + dz * ratio,
    };
  };
}
