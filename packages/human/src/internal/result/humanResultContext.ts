import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

/** Keep the source findings while naming the Human operation that used them. */
export function humanResultContext(
  result: IAutoMovieResult.IFailure<IAutoMovieGeometryError>,
  label: string,
): IAutoMovieResult.IFailure<IAutoMovieGeometryError> {
  return {
    ...result,
    errors: result.errors.map((error: IAutoMovieGeometryError): IAutoMovieGeometryError => ({
      ...error,
      reason: `${label}: ${error.reason}`,
    })),
  };
}
