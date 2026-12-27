import type { IAutoMovieVideoEncodingError } from "@automovie/interface";

/** Tell what of a film's sound list cannot be heard as stated. */
export function filmSoundFinding(
  path: string,
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
  filmTime?: number,
): IAutoMovieVideoEncodingError {
  return {
    domain: "video-encoding",
    kind: "audio",
    severity: "error",
    path,
    value,
    expected,
    reason,
    fix,
    ...(filmTime === undefined ? {} : { location: { filmTime } }),
  };
}
