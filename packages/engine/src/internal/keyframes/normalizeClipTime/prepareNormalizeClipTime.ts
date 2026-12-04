import type { ClipReader } from "./ClipReader";
import { prepareNativeClipReader } from "./prepareNativeClipReader";
import type { AutoMovieMotionLoop } from "@automovie/interface";

/* Bind source state for a native clip's unbounded playback. */
export function prepareNormalizeClipTime(
  duration: number,
  loop: AutoMovieMotionLoop,
): (t: number) => number {
  const read: ClipReader = prepareNativeClipReader(duration, loop, "after");
  return (t: number): number => read(t).time;
}
