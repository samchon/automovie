import type {
  IAutoMovieSectionPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

export function sectionPlaneDistance(
  plane: IAutoMovieSectionPlane,
  point: IAutoMovieVector3,
): number {
  const length: number = Math.hypot(
    plane.normal.x,
    plane.normal.y,
    plane.normal.z,
  );
  if (length === 0)
    throw new RangeError("Section plane normal must be a non-zero vector.");

  return (
    (plane.normal.x * (point.x - plane.point.x) +
      plane.normal.y * (point.y - plane.point.y) +
      plane.normal.z * (point.z - plane.point.z)) /
    length
  );
}
