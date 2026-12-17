import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanCueTrack } from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import type { ICueTrackOutcome } from "./ICueTrackOutcome";

/**
 * Time a front passing over one place: `rise` when it arrives, `peak` when half
 * its width has passed and `down` when all of it has.
 *
 * A front at a constant speed reaches a place after the distance along its
 * direction over that speed. A place at or behind the start rises at once.
 */
export function placePassingCues(
  track: IAutoMovieMotionHumanCueTrack.IPassing,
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
  const ahead: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(track.at, track.from),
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
