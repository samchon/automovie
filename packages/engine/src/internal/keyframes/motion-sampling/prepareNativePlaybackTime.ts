import type { AutoMovieMotionLoop } from "@automovie/interface";

import { preparePlaybackClock } from "./preparePlaybackClock";

interface INativePlaybackTime {
  readonly duration: number;
  readonly loop: AutoMovieMotionLoop;
}

function scalarSecond(time: number): number {
  return time;
}

/** Prepare native clip sampling with only the local second as output. */
export function prepareNativePlaybackTime(
  clip: INativePlaybackTime,
): (t: number) => number {
  const end: number = Math.max(0, clip.duration);
  const prepared: ReturnType<typeof preparePlaybackClock<number>> =
    preparePlaybackClock(
      {
        source: { start: 0, end },
        placement: { offset: 0, scale: 1 },
        loop: end > 0 ? clip.loop : "none",
        parent: { start: -Infinity, end: Infinity },
      },
      scalarSecond,
    );
  if (!prepared.success) throw new Error(prepared.fix);
  return prepared.value.bind("after");
}
