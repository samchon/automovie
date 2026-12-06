import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The centre a point turns about to go from `from` to `to` by `degrees` about
 * +Y: `to = C + R (from - C)`, so `(I - R) C = to - R from`, with `I - R` =
 * `[[1 - c, -s], [s, 1 - c]]` on (x, z) for a turn about +Y.
 */
export function humanTravelLeafWalkPlanCentre(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  degrees: number,
): IAutoMovieVector3 {
  const r: number = (degrees * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  const rotated: IAutoMovieVector3 = {
    x: c * from.x + s * from.z,
    y: from.y,
    z: -s * from.x + c * from.z,
  };
  const bx: number = to.x - rotated.x;
  const bz: number = to.z - rotated.z;
  const det: number = (1 - c) ** 2 + s ** 2;
  return {
    x: ((1 - c) * bx + s * bz) / det,
    y: from.y,
    z: (-s * bx + (1 - c) * bz) / det,
  };
}
