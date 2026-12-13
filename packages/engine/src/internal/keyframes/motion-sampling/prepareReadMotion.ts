import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";

import { prepareSegment } from "../keyframeSearch/prepareSegment";
import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareEasedSegment } from "./prepareEasedSegment";
import { prepareNativePlaybackTime } from "./prepareNativePlaybackTime";

/**
 * Read an authored key directly and ease only between keys.
 *
 * An interior key advances the cursor to its outgoing segment. Interpolating
 * that segment at zero would add absent channels from the next key.
 * Clamped endpoints leave the cursor unchanged.
 *
 * @see https://github.com/KhronosGroup/glTF/blob/f6925ecaa292418b810369de31949e898e81a467/specification/2.0/Specification.adoc#animations-interpolations
 */
export function prepareReadMotion<T>(
  motion: IAutoMovieMotion,
  atKey: (key: IAutoMovieKeyframe, index: number) => T,
  interior: (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ) => (u: number) => T,
  pose: "borrow" | "snapshot" = "borrow",
): (t: number, cursor?: ISegmentCursor) => T {
  const keys: readonly IAutoMovieKeyframe[] = motion.keyframes;
  // A pose interval and its exact keys must share one read of each joint
  // array and root. A singleton has no interval, and a root or axis reader
  // needs only its own channels.
  const snapshot: boolean = pose === "snapshot" && keys.length > 1;
  const frames: readonly IAutoMovieKeyframe[] = keys.map(
    (key: IAutoMovieKeyframe): IAutoMovieKeyframe => {
      const frame: IAutoMovieKeyframe = { ...key };
      if (snapshot) frame.pose = { ...frame.pose };
      return frame;
    },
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
    if (local <= first.time) return atKey(first, 0);
    if (local >= last.time) return atKey(last, frames.length - 1);
    const hasCursor: boolean = typeof cursor === "object" && cursor !== null;
    const index: number = segmentOf(
      local,
      hasCursor ? cursor!.segment : undefined,
    );
    if (hasCursor) cursor!.segment = index;
    const key: IAutoMovieKeyframe = frames[index]!;
    return local === key.time ? atKey(key, index) : segments[index]!(local);
  };
}
