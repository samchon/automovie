import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { PlaybackProjection } from "./PlaybackProjection";
import type { ProjectedBinding } from "./ProjectedBinding";
import type { ProjectedRead } from "./ProjectedRead";
import { playbackSourceSide } from "./playbackSourceSide";

/**
 * Godot 7c97c297 Animation::track_get_key_indices_in_range separates the
 * closing and opening ranges at a wrap. Blender 93044e11
 * nlastrip_get_frame_actionclip reads the closing leg at the final whole repeat.
 * Use exact projected seam seconds and the selected approach.
 *
 * @reference [Godot](https://github.com/godotengine/godot): the closing and the opening
 * range at a wrap
 * @reference [Blender](https://github.com/blender/blender): the closing leg read at the
 * last whole repeat, its principle alone
 */
export function preparePeriodicPlayback<T>(
  from: number,
  to: number,
  rate: number,
  span: number,
  mirror: boolean,
  first: number,
  last: number,
  seam: (leg: number) => number,
  legAt: (t: number) => number,
  project: PlaybackProjection<T>,
): ProjectedBinding<T> {
  const openingSide: AutoMovieMotionSampleSide = playbackSourceSide(
    "after",
    rate,
  );
  const closingSide: AutoMovieMotionSampleSide = playbackSourceSide(
    "before",
    rate,
  );
  const end: T = project(to, closingSide, rate);
  const start: T = project(from, openingSide, rate);
  const openingBoth: T = project(from, openingSide, undefined);
  const closingBoth: T = project(to, closingSide, undefined);
  const reversedStart: T = project(to, closingSide, -rate);
  const reversedEnd: T = project(from, openingSide, -rate);
  const period: number = mirror ? 2 * span : span;
  return (side: AutoMovieMotionSampleSide): ProjectedRead<T> => {
    const forwardSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const reverseSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      -rate,
    );
    const forwardJoin: T =
      side === "both"
        ? openingBoth
        : side === "after"
          ? start
          : mirror
            ? reversedEnd
            : end;
    const reverseJoin: T =
      side === "both" ? closingBoth : side === "after" ? reversedStart : end;
    // A strict interior second can round onto a source endpoint. Keep the
    // current leg's inward limit and rate, even on a mirrored return.
    function interior(time: number, reversed: boolean): T {
      if (rate > 0 ? time <= from : time >= from)
        return reversed ? reversedEnd : start;
      if (rate > 0 ? time >= to : time <= to)
        return reversed ? reversedStart : end;
      return project(
        time,
        reversed ? reverseSide : forwardSide,
        reversed ? -rate : rate,
      );
    }
    return (t: number): T => {
      if (t === first) return forwardJoin;
      if (t === last) return mirror ? reverseJoin : forwardJoin;
      if (first < t && t < last) {
        const elapsed: number = t - first;
        const remaining: number = last - t;
        const time: number =
          elapsed <= remaining ? from + elapsed * rate : to - remaining * rate;
        return interior(time, false);
      }
      const leg: number = legAt(t);
      const opening: number = seam(leg);
      const closing: number = seam(leg + 1);
      let reversed: boolean = mirror && leg % 2 !== 0;
      let elapsed: number = t - opening;
      let remaining: number = closing - t;
      if (!(Number.isSafeInteger(leg) && opening <= t && t < closing)) {
        const displacement: number = t - first;
        // Far seconds can overflow their displacement.
        const remainder: number =
          Math.abs(displacement) === Infinity
            ? ((t % period) - (first % period)) % period
            : displacement % period;
        const phase: number = remainder < 0 ? remainder + period : remainder;
        reversed = mirror && phase >= span;
        elapsed = reversed ? phase - span : phase;
        remaining = span - elapsed;
      }
      if (elapsed === 0) return reversed ? reverseJoin : forwardJoin;
      const slope: number = reversed ? -rate : rate;
      const time: number =
        elapsed <= remaining
          ? (reversed ? to : from) + elapsed * slope
          : (reversed ? from : to) - remaining * slope;
      return interior(time, reversed);
    };
  };
}
