import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";

import { prepareSegment } from "../keyframeSearch/prepareSegment";
import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareEasedSegment } from "./prepareEasedSegment";
import { prepareNativePlaybackTime } from "./prepareNativePlaybackTime";

/**
 * Prepare the clamped or wrapped key or eased segment for the requested
 * projection. An interior read starts its segment search at an optional
 * caller-owned cursor and writes the segment it lands in back to it; endpoint
 * reads leave the cursor as it was.
 */
export function prepareReadMotion<T>(
  motion: IAutoMovieMotion,
  endpoint: (key: IAutoMovieKeyframe, index: number) => T,
  interior: (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ) => (u: number) => T,
): (t: number, cursor?: ISegmentCursor) => T {
  const frames: readonly IAutoMovieKeyframe[] = motion.keyframes.map(
    (key: IAutoMovieKeyframe): IAutoMovieKeyframe => ({ ...key }),
  );
  if (frames.length === 0)
    throw new Error(`motion "${motion.id}" must have keyframes to sample`);

  const clipTime: (t: number) => number = prepareNativePlaybackTime(motion);
  const first: IAutoMovieKeyframe = frames[0]!;
  const last: IAutoMovieKeyframe = frames[frames.length - 1]!;
  const segments: ((t: number) => T)[] = [];
  for (let k: number = 0; k + 1 < frames.length; ++k)
    segments.push(
      prepareEasedSegment(
        frames[k]!,
        frames[k + 1]!,
        interior(frames[k]!, frames[k + 1]!, k),
      ),
    );
  // Precondition: the clip has strictly increasing keyframe times (the contract
  // validateMotion enforces), so the binary search lands on a segment with a
  // positive span.
  const segmentOf: (t: number, hint?: number) => number = prepareSegment(
    frames.length,
    (index: number): number => frames[index]!.time,
    "next",
  );
  return (t: number, cursor?: ISegmentCursor): T => {
    const local: number = clipTime(t);
    if (local <= first.time) return endpoint(first, 0);
    if (local >= last.time) return endpoint(last, frames.length - 1);
    const hasCursor: boolean = typeof cursor === "object" && cursor !== null;
    const index: number = segmentOf(
      local,
      hasCursor ? cursor!.segment : undefined,
    );
    if (hasCursor) cursor!.segment = index;
    return segments[index]!(local);
  };
}
