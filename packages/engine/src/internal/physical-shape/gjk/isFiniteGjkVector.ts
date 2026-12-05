import type { IAutoMovieVector3 } from "@automovie/interface";

export function isFiniteGjkVector(point: IAutoMovieVector3): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Number.isFinite(point.z)
  );
}
