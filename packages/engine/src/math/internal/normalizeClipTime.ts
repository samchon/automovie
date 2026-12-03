import type {
  AutoMovieMotionLoop,
  AutoMovieMotionSampleSide,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

export namespace normalizeClipTime {
  /* Bind source state for a native clip's unbounded playback. */
  export function prepareNormalizeClipTime(
    duration: number,
    loop: AutoMovieMotionLoop,
  ): (t: number) => number {
    const read: ClipReader = prepareNativeClipReader(duration, loop, "after");
    return (t: number): number => read(t).time;
  }

  /* Fold a mirror loop and report the direction immediately before its instant. */
  export function prepareMirrorClipTime(
    duration: number,
  ): (t: number) => IMirrorClipTime {
    const read: ClipReader = prepareNativeClipReader(
      duration,
      "mirror",
      "before",
    );
    return (t: number): IMirrorClipTime => {
      const { time, rate }: AutoMovieEngineMotionSampling.IPlaybackSecond =
        read(t);
      return {
        time,
        reversedFromLeft: rate !== undefined && rate < 0,
      };
    };
  }
}

interface IMirrorClipTime {
  time: number;
  reversedFromLeft: boolean;
}

type ClipReader = (t: number) => AutoMovieEngineMotionSampling.IPlaybackSecond;

function prepareNativeClipReader(
  duration: number,
  loop: AutoMovieMotionLoop,
  side: AutoMovieMotionSampleSide,
): ClipReader {
  const prepared: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = AutoMovieEngineMotionSampling.preparePlaybackTime({
    source: { start: 0, end: Math.max(0, duration) },
    placement: { offset: 0, scale: 1 },
    loop: duration > 0 ? loop : "none",
    parent: { start: -Infinity, end: Infinity },
  });
  if (!prepared.success) throw new Error(prepared.fix);
  return prepared.value(side);
}
