import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { IPlaybackBoundary } from "./IPlaybackBoundary";
import type { PlaybackProjection } from "./PlaybackProjection";
import type { ProjectedBinding } from "./ProjectedBinding";
import type { ProjectedRead } from "./ProjectedRead";
import { playbackSourceSide } from "./playbackSourceSide";
import { projectedPlaybackBoundary } from "./projectedPlaybackBoundary";

/**
 * Bind a clock that plays its source once, holding each end outside the
 * projected source.
 */
export function prepareUnloopedPlayback<T>(
  from: number,
  to: number,
  first: number,
  last: number,
  offset: number,
  rate: number,
  project: PlaybackProjection<T>,
): ProjectedBinding<T> {
  if (from === to) {
    const point: T = project(from, "both", 0);
    const read: ProjectedRead<T> = (): T => point;
    return (): ProjectedRead<T> => read;
  }
  const opening: IPlaybackBoundary<T> = projectedPlaybackBoundary(
    from,
    playbackSourceSide("after", rate),
    rate,
    project,
  );
  const closing: IPlaybackBoundary<T> = projectedPlaybackBoundary(
    to,
    playbackSourceSide("before", rate),
    rate,
    project,
  );
  const sourceOffset: number = offset * rate;
  const low: number = Math.min(from, to);
  const high: number = Math.max(from, to);
  const atLow: T = rate > 0 ? opening.inward : closing.inward;
  const atHigh: T = rate > 0 ? closing.inward : opening.inward;
  return (side: AutoMovieMotionSampleSide): ProjectedRead<T> => {
    const sourceSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const atFirst: T =
      side === "after"
        ? opening.inward
        : side === "before"
          ? opening.held
          : opening.both;
    const atLast: T =
      side === "before"
        ? closing.inward
        : side === "after"
          ? closing.held
          : closing.both;
    return (t: number): T => {
      if (t <= first) return t === first ? atFirst : opening.held;
      if (t >= last) return t === last ? atLast : closing.held;
      // Far seconds can overflow their displacement.
      const displacement: number = t - offset;
      const time: number =
        Math.abs(displacement) === Infinity
          ? t * rate - sourceOffset
          : displacement * rate;
      // The parent second is strictly inside. If the inverse rounds onto
      // or past a source endpoint, only the inward limit belongs to this leg.
      if (time <= low) return atLow;
      if (time >= high) return atHigh;
      return project(time, sourceSide, rate);
    };
  };
}
