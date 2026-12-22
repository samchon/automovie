import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** Read the point-only path when the source provides it. */
export function solidSurfacePoint(
  surface: IAutoMovieSolidSurface,
  station: number,
  phase: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const read: IAutoMovieSolidSurface["point"] = surface.point;
  if (read !== undefined) return read.call(surface, station, phase);
  const sample: ReturnType<typeof surface.jet> = surface.jet(station, phase);
  return sample.success ? { ...sample, value: sample.value.p } : sample;
}
