import type { ClipReader } from "./ClipReader";
import type {
  AutoMovieMotionLoop,
  AutoMovieMotionSampleSide,
} from "@automovie/interface";
import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";

export function prepareNativeClipReader(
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
