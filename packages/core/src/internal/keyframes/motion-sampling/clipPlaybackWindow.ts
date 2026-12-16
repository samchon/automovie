import type { AutoMovieMotionSampleSide } from "@automovie/interface";

import type { IPlaybackBoundary } from "./IPlaybackBoundary";
import type { IPlaybackClock } from "./IPlaybackClock";
import type { ProjectedBinding } from "./ProjectedBinding";
import type { ProjectedRead } from "./ProjectedRead";

/** Apply the same endpoint ownership to numeric and differential projections. */
export function clipPlaybackWindow<T>(
  clock: IPlaybackClock<T>,
  boundary: (inward: T) => IPlaybackBoundary<T>,
): ProjectedBinding<T> {
  const start: number = clock.open;
  const end: number = clock.close;
  if (start === end || clock.pointSource) {
    const held: T = boundary(clock.bind(clock.pointSide)(start)).held;
    const read: ProjectedRead<T> = (): T => held;
    return (): ProjectedRead<T> => read;
  }
  // An unbounded side of the window has no boundary.
  const opening: IPlaybackBoundary<T> | undefined =
    start === -Infinity
      ? undefined
      : boundary(clock.bind("after")(start));
  const closing: IPlaybackBoundary<T> | undefined =
    end === Infinity ? undefined : boundary(clock.bind("before")(end));
  if (opening === undefined && closing === undefined)
    return clock.bind;
  return (side: AutoMovieMotionSampleSide): ProjectedRead<T> => {
    const read: ProjectedRead<T> = clock.bind(side);
    const atStart: T | undefined =
      opening?.[
        side === "after" ? "inward" : side === "both" ? "both" : "held"
      ];
    const atEnd: T | undefined =
      closing?.[
        side === "before" ? "inward" : side === "both" ? "both" : "held"
      ];
    return (t: number): T => {
      if (t <= start && opening !== undefined)
        return t === start ? atStart! : opening.held;
      if (t >= end && closing !== undefined)
        return t === end ? atEnd! : closing.held;
      return read(t);
    };
  };
}
