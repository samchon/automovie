import type { ClipReader } from "./ClipReader";
import { prepareNativeClipReader } from "./prepareNativeClipReader";
import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

/** Fold a mirror loop and report the direction immediately before its instant. */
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

interface IMirrorClipTime {
  time: number;
  reversedFromLeft: boolean;
}
