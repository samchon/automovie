import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Check both serialized angles and shader cutoff cosines after narrowing. */
export function fitsGltfSpot(outer: number, inner: number): boolean {
  return outer > 0 && outer <= Math.PI / 2 && Math.fround(inner) < Math.fround(outer)
    && Math.fround(AutoMovieGeometryMath.cos(inner)) > Math.fround(AutoMovieGeometryMath.cos(outer))
    && Math.fround(AutoMovieGeometryMath.cos(Math.fround(inner))) > Math.fround(AutoMovieGeometryMath.cos(Math.fround(outer)));
}
