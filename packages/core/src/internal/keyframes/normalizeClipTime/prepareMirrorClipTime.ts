import type { AutoMovieCoreMotionSampling } from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import type { ClipReader } from "./ClipReader";
import type { IMirrorClipTime } from "./IMirrorClipTime";
import { prepareNativeClipReader } from "./prepareNativeClipReader";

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
    const { time, rate }: AutoMovieCoreMotionSampling.IPlaybackSecond =
      read(t);
    return {
      time,
      reversedFromLeft: rate !== undefined && rate < 0,
    };
  };
}
