import {
  AutoMovieGeometryKeyframeSearch,
  AutoMovieGeometryKeyframesOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
} from "@automovie/interface";

import type { ISegmentCursor } from "./ISegmentCursor";
import { prepareEasedSegment } from "./prepareEasedSegment";

const prepareSegment = AutoMovieGeometryKeyframeSearch.prepareSegment;
const prepareNativePlaybackTime = AutoMovieGeometryKeyframesOperations.prepareNativePlaybackTime;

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
  const segmentCount: number = frames.length - 1;
  const segments: ((t: number) => T)[] = new Array<(t: number) => T>(
    segmentCount,
  );
  const firstTime: number = first.time;
  const step: number = segmentCount > 0 ? frames[1]!.time - firstTime : 0;
  const stepTolerance: number =
    1e-12 * Math.max(1, Math.abs(firstTime), Math.abs(last.time));
  let uniform: boolean = segmentCount >= 2 && step > 0;
  for (let k: number = 0; k < segmentCount; ++k) {
    const lo: IAutoMovieKeyframe = frames[k]!;
    const hi: IAutoMovieKeyframe = frames[k + 1]!;
    if (uniform && Math.abs(hi.time - lo.time - step) > stepTolerance)
      uniform = false;
    segments[k] = prepareEasedSegment(lo, hi, interior(lo, hi, k));
  }
  // Precondition: the clip has strictly increasing keyframe times (the contract
  // validateMotion enforces). Uniformly spaced clips index directly in O(1)
  // arithmetic with exact boundary verification; irregular clips bisect in
  // O(log K) with caller-hint acceleration.
  let segmentOf: (t: number, hint?: number) => number;
  if (uniform) {
    const invStep: number = 1 / step;
    const final: number = segmentCount - 1;
    segmentOf = (local: number): number => {
      let index: number = Math.floor((local - firstTime) * invStep);
      if (index < 0) index = 0;
      else if (index > final) index = final;
      while (index > 0 && local < frames[index]!.time) --index;
      while (index < final && local >= frames[index + 1]!.time) ++index;
      return index;
    };
  } else {
    segmentOf = prepareSegment(
      frames.length,
      (index: number): number => frames[index]!.time,
      "next",
    );
  }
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
