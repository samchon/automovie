import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";

/**
 * Time a front passing over one place: `rise` when it arrives, `peak` when half
 * its width has passed and `down` when all of it has.
 *
 * A front at a constant speed reaches a place after the distance along its
 * direction over that speed. A place at or behind the start rises at once.
 *
 * @param track The passing front.
 * @param start Where a performer starts, when the place names one; absent
 *   where no film casts performers.
 */
export function placePassingCues(
  track: IAutoMovieMotionHumanCueTrack.IPassing,
  start?: (
    subject: string,
  ) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>,
): ICueTrackOutcome {
  for (const admitted of [
    admitHumanNumericRange("speed", track.speed, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m/s",
    }),
    admitHumanNumericRange("width", track.width, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m",
    }),
  ])
    if (!admitted.success) return admitted;
  let at: IAutoMovieVector3;
  if ("x" in track.at) at = track.at;
  else {
    if (start === undefined || track.at.entity === undefined)
      return refuseHumanMotion({
        kind: "participant",
        axis: "at",
        value: track.at.entity ?? null,
        reason: "the front passes over a performer's start, but no cast performer is named here",
        fix: "name a performer the film casts, or give the place in world metres",
      });
    const read: ReturnType<typeof start> = start(track.at.entity);
    if (!read.success)
      return {
        success: false,
        value: null,
        errors: read.errors.map((error: IAutoMovieMotionError): IAutoMovieMotionError => ({
          ...error,
          axis: `at.${error.axis}`,
        })),
      };
    at = read.value;
  }
  const ahead: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(at, track.from),
    track.direction,
  );
  const rise: number = track.time + Math.max(0, ahead) / track.speed;
  const duration: number = track.width / track.speed;
  return {
    success: true,
    value: [
      { name: "rise", time: rise },
      { name: "peak", time: rise + duration / 2 },
      { name: "down", time: rise + duration },
    ],
  };
}
