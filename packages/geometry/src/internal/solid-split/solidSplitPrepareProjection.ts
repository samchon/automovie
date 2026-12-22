import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Drop the dominant normal coordinate and orient the remaining chart. */
export function solidSplitPrepareProjection(
  normal: IAutoMovieVector3,
  origin: IAutoMovieVector3,
): (point: IAutoMovieVector3) => IAutoMoviePlanarPoint {
  const x: number = Math.abs(normal.x);
  const y: number = Math.abs(normal.y);
  const z: number = Math.abs(normal.z);
  const axis: keyof IAutoMovieVector3 =
    x >= y && x >= z ? "x" : y >= z ? "y" : "z";
  const u: keyof IAutoMovieVector3 = axis === "x"
    ? "y"
    : axis === "y"
      ? "z"
      : "x";
  const v: keyof IAutoMovieVector3 = axis === "x"
    ? "z"
    : axis === "y"
      ? "x"
      : "y";
  const sign: number = Math.sign(normal[axis]);
  return (point: IAutoMovieVector3): IAutoMoviePlanarPoint => ({
    x: point[u] - origin[u],
    y: (point[v] - origin[v]) * sign,
  });
}
