import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The plane that climbs from one point to another and stays level across that
 * direction.
 */
export function slopeBetween(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieHeightRule.IPlane {
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  if (x === 0 && z === 0)
    throw new RangeError("A slope needs two points at different places on the ground plan.");
  const climb: number = (to.y - from.y) / (x * x + z * z);
  const slopeX: number = x * climb;
  const slopeZ: number = z * climb;
  return {
    kind: "plane",
    originHeight: from.y - slopeX * from.x - slopeZ * from.z,
    slopeX,
    slopeZ,
  };
}
