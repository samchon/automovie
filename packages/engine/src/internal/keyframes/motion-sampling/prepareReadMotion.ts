import { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";
import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";
import type { PlaybackRead } from "./PlaybackRead";
import { prepareCubicBezierEasing } from "./prepareCubicBezierEasing";
import { prepareEase } from "./prepareEase";
import { preparePlaybackTime } from "./preparePlaybackTime";

/*
 * Prepare the clamped or wrapped key or eased segment for the requested
 * projection.
 */
export function prepareReadMotion<T>(
  motion: IAutoMovieMotion,
  endpoint: (key: IAutoMovieKeyframe, index: number) => T,
  interior: (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ) => (u: number) => T,
): (t: number) => T {
  const frames: readonly IAutoMovieKeyframe[] = motion.keyframes.map(
    (key: IAutoMovieKeyframe): IAutoMovieKeyframe => ({ ...key }),
  );
  if (frames.length === 0)
    throw new Error(`motion "${motion.id}" must have keyframes to sample`);

  const playback: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = preparePlaybackTime({
    source: { start: 0, end: Math.max(0, motion.duration) },
    placement: { offset: 0, scale: 1 },
    loop: motion.duration > 0 ? motion.loop : "none",
    parent: { start: -Infinity, end: Infinity },
  });
  if (!playback.success) throw new Error(playback.fix);
  const clipTime: PlaybackRead = playback.value("after");
  const first: IAutoMovieKeyframe = frames[0]!;
  const last: IAutoMovieKeyframe = frames[frames.length - 1]!;
  const segments: ((t: number) => T)[] = [];
  for (let k: number = 0; k + 1 < frames.length; ++k)
    segments.push(
      prepareSegment(
        frames[k]!,
        frames[k + 1]!,
        interior(frames[k]!, frames[k + 1]!, k),
      ),
    );
  // Precondition: the clip has strictly increasing keyframe times (the contract
  // validateMotion enforces), so the binary search lands on a segment with a
  // positive span.
  const segmentOf: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      frames.length,
      (index: number): number => frames[index]!.time,
      "next",
    );
  return (t: number): T => {
    const local: number = clipTime(t).time;
    if (local <= first.time) return endpoint(first, 0);
    if (local >= last.time) return endpoint(last, frames.length - 1);
    return segments[segmentOf(local)]!(local);
  };
}

/*
 * One eased segment between two keys, by the clip's second.
 */
function prepareSegment<T>(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  interior: (u: number) => T,
): (t: number) => T {
  const start: number = lo.time;
  const span: number = hi.time - lo.time;
  const ease: (ratio: number) => number =
    lo.easing === "cubicBezier" && lo.bezier !== null
      ? prepareCubicBezierEasing(lo.bezier)
      : prepareEase(lo.easing);
  return (t: number): T => interior(ease((t - start) / span));
}
