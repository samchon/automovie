import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planeHeight } from "./planeHeight";

/**
 * The plane that climbs from one point to another and stays level across that
 * direction.
 */
export function slopeBetween(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieHeightRule.IPlane {
  let x: number = to.x - from.x;
  let z: number = to.z - from.z;
  let rise: number = to.y - from.y;
  if (Math.max(Math.abs(x), Math.abs(z), Math.abs(rise)) === Infinity) {
    x = to.x / 2 - from.x / 2;
    z = to.z / 2 - from.z / 2;
    rise = to.y / 2 - from.y / 2;
  }
  if (x === 0 && z === 0)
    throw new RangeError("A slope needs two points at different places on the ground plan.");
  const span: number = Math.max(Math.abs(x), Math.abs(z));
  const dx: number = x / span;
  const dz: number = z / span;
  const lengthSquared: number = dx * dx + dz * dz;
  const ratio: number = rise / span;
  const climb: number = Math.abs(ratio) === Infinity
    ? (rise / lengthSquared) / span
    : ratio / lengthSquared;
  const slopeX: number = dx * climb;
  const slopeZ: number = dz * climb;
  return {
    kind: "plane",
    originHeight: planeHeight(from.y, -slopeX, -slopeZ, from.x, from.z),
    slopeX,
    slopeZ,
  };
}
