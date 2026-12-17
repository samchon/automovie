import type {
  IAutoMoviePlaybackTimeline,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { AutoMovieCoreFrameClock } from "../../film/composition/AutoMovieCoreFrameClock";
import { canonicalProductionFrameRate } from "./canonicalProductionFrameRate";
import { identifyPlaybackRate } from "./identifyPlaybackRate";

/** Keep exact cut ownership separate from continuous second-domain sampling. */
export function preparePlaybackClock(
  rate: number | IAutoMovieProductionFrameRate,
): AutoMovieCoreFrameClock.IPlayback {
  const ratio: IAutoMovieProductionFrameRate | null = typeof rate === "number"
    ? identifyPlaybackRate(rate)
    : canonicalProductionFrameRate(rate);
  const fps: number = typeof rate === "number"
    ? rate
    : ratio!.numerator / ratio!.denominator;
  if (!(fps > 0 &&
    Number.isFinite(fps)))
    throw new RangeError("Playback fps must be finite and positive.");
  const denominator: number = ratio?.denominator ?? 1;
  const numerator: number = ratio?.numerator ?? fps;
  return { frame, schedule, seconds };

  function seconds(
    index: number,
    origin: number = 0,
    opening?: number,
  ): number {
    if (index === origin) return 0;
    return opening === undefined
      ? (index - origin) / fps
      : index / fps - opening;
  }

  function frame(seconds: number): number | null {
    if (seconds === 0) return 0;
    if (!(seconds > 0 && Number.isFinite(seconds))) return null;
    const index: number = Math.round(seconds * fps);
    if (!Number.isSafeInteger(index)) return null;
    // For a valid rational projection the inverse multiplies three rounded
    // quantities (frame*d/n, n/d and their product). Each normal rounding
    // contributes at most 2^-53 relative error. With frame*d a safe integer
    // the total error is below 3.5 frames, so the rounded candidate differs
    // by at most three. Scalar projection needs only two roundings.
    if (matches(index)) return unique(index);
    for (let distance: number = 1; distance <= 3; ++distance) {
      if (matches(index - distance)) return unique(index - distance);
      if (matches(index + distance)) return unique(index + distance);
    }
    return null;

    function matches(i: number): boolean {
      if (i <= 0 || !Number.isSafeInteger(i)) return false;
      const ticks: number = i * denominator;
      if (!Number.isSafeInteger(ticks))
        return typeof rate === "number" &&
        i / fps === seconds;
      return i / fps === seconds || ticks / numerator === seconds;
    }

    function unique(i: number): number | null {
      // Both forward projections are monotone. Reject a boundary shared with
      // its neighbour, including a collision across the two spellings.
      return matches(i - 1) || matches(i + 1) ? null : i;
    }
  }

  function schedule(
    timeline: IAutoMoviePlaybackTimeline,
  ): AutoMovieCoreFrameClock.ISchedule | null {
    if (!timeline.entries.length) return null;
    let count: number = 0;
    let end: number = 0;
    const openings: Map<number, number> = new Map();
    for (const entry of timeline.entries) {
      if (entry.start !== end) return null;
      const span: number | null = frame(entry.played);
      if (span === null || span === 0) return null;
      // Only an exact frame-grid occurrence can restore an authored opening.
      // Preserve each surrounding frame and refuse indistinguishable instants.
      if (!(entry.start > (count - 1) / fps && entry.start < (count + 1) / fps))
        return null;
      if (entry.start !== count / fps) openings.set(count, entry.start);
      count += span;
      end = entry.start + entry.played;
      if (
        !Number.isSafeInteger(count) ||
        !(end >
        entry.start) ||
        !Number.isFinite(end)
      )
        return null;
    }
    if (
      end !== timeline.runtime ||
      !(end > (count -
      1) / fps &&
      end < (count +
      1) / fps)
    )
      return null;
    return {
      frames: count,
      seconds(index: number): number {
        return openings.get(index) ?? index / fps;
      },
    };
  }
}
