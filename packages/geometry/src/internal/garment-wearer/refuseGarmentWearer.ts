import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

export function refuseGarmentWearer(
  path: string,
  value: unknown,
  reason: string,
  section: string = "section",
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "geometry",
        kind: "measurement",
        severity: "error",
        path,
        value,
        expected: `A single indexed wearer generation with an identifiable ${section}.`,
        reason,
        fix: "Check the skin generation, pose revision, selected region and measurement level.",
      },
    ],
  };
}
