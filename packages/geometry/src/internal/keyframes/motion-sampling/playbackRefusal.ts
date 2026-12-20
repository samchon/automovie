import type { AutoMovieGeometryMotionSampling } from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";

/** A finding about a named playback clock input. */
export function playbackRefusal(
  cause: AutoMovieGeometryMotionSampling.PlaybackTimeFailure,
  axis: string,
  value: number,
  expected: string,
  fix: string,
): AutoMovieGeometryMotionSampling.IPlaybackTimeError {
  return {
    domain: "constraint",
    kind: cause === "scale" ? "range" : "temporal",
    cause,
    severity: "error",
    path: `$input.${axis}`,
    value,
    expected,
    reason: `The clock's ${axis} of ${value} does not admit ${expected}.`,
    fix,
  };
}
