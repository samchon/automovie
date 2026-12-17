import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfTrack } from "./IGltfTrack";
import { gltfTrackError } from "./gltfTrackError";

/**
 * Check each direction at the union of declared boundaries before reducing
 * any channel. STEP owns its right limit and holds its preceding key to the
 * left. All other supported laws are continuous on the exported span.
 * Only the actual values are reusable during adaptive refinement. Discard
 * each side after comparison so the cache does not triple in size.
 */
export function checkGltfContinuity(
  tracks: readonly IGltfTrack[],
  span: IAutoMovieExportClips.IClip,
  cuts: readonly number[],
  spatial: boolean,
  sample: (
    time: number,
    side: "before" | "at" | "after",
  ) => number[][] | IAutoMovieExportError,
): IAutoMovieExportError | null {
  let previous: number[][] | undefined;
  for (const time of cuts) {
    const frame: ReturnType<typeof sample> = sample(time, "at");
    if (!Array.isArray(frame)) return frame;
    for (const side of ["before", "after"] as const) {
      if (side === "before" ? time === span.start : time === span.end) continue;
      const limit: ReturnType<typeof sample> = sample(time, side);
      if (!Array.isArray(limit)) return limit;
      for (const track of tracks) {
        const { slot, channel } = track;
        const step: boolean = channel.interpolation === "STEP";
        const expected: number[] = step && side === "before"
          ? previous![slot]!
          : frame[slot]!;
        if (gltfTrackError(track, limit[slot]!, expected) !== 0)
          return discontinuity(time, channel.interpolation);
      }
    }
    for (const track of tracks) {
      const { slot, channel } = track;
      const key: boolean = channel.times[track.cursor] === time;
      if (key) ++track.cursor;
      if (time === span.end && channel.interpolation === "STEP" &&
        Math.fround(time - span.start) !== time - span.start &&
        gltfTrackError(track, frame[slot]!, previous![slot]!) === 0) continue;
      if (key || time === span.start || time === span.end)
        track.keys.set(time, frame[slot]!);
      else if (
        channel.interpolation === "STEP" &&
        gltfTrackError(track, frame[slot]!, previous![slot]!) !== 0
      )
        return discontinuity(time, channel.interpolation);
    }
    previous = frame;
  }
  // Coincident joint transforms at the keys can conceal large interior
  // changes under opposing rotations. This remains sampled evidence.
  if (spatial)
    for (let i: number = 1; i < cuts.length; ++i) {
      const start: number = cuts[i - 1]!;
      const end: number = cuts[i]!;
      const middle: number = start + (end - start) / 2;
      if (!(start < middle && middle < end))
        return exportError("interval", "clips", start, "An interior spatial observation",
          "The sampling clock cannot resolve this span.", "Use a closer time origin.");
      const pose: ReturnType<typeof sample> = sample(middle, "at");
      if (!Array.isArray(pose)) return pose;
    }
  return null;

  function discontinuity(time: number, law: string): IAutoMovieExportError {
    return exportError(
      "interval",
      "clips",
      time,
      "Limits consistent with " + law,
      "One-sided values disagree with the declared playback law.",
      "Declare all changes or split the span.",
    );
  }

}
