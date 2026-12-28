import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieTolerance } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipRate } from "./IClipRate";
import type { IClipSecond } from "./IClipSecond";
import { constantClipTrack } from "./constantClipTrack";
import { joinClipNumbers } from "./joinClipNumbers";
import { joinClipTurns } from "./joinClipTurns";
import { measureFrameRate } from "./measureFrameRate";

/**
 * Read the recording at its own seconds and between them until cubics through the samples
 * follow it.
 *
 * An interval is halved while an interior sample misses by more than half the error.
 * A cubic can cross its chord in the middle and turn on both sides. Check the middle
 * of each half then, and keep those readings for the children of a split.
 *
 * @param read Reads the recording at a second.
 * @param error Greatest errors in the lengths of the recording. The keys take the other half.
 */
export function sampleClip(
  read: ClipFrameReader,
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  seconds: readonly IClipSecond[],
  error: IAutoMovieTolerance,
): readonly IClipFrame[] {
  if (numbers.length === 0 && links.every(({ used, translation, rotation, scale }) =>
    !used || [translation, rotation, scale].every((track) => !track || constantClipTrack(track))))
    return seconds.map(({ time, jumps }) => read(time, jumps));
  const cubic = (track: IClipLink["translation"]): boolean =>
    track?.interpolation === "cubicspline" && track.times.length > 1;
  const curved: boolean = numbers.some(({ track }) => cubic(track)) ||
    links.some(({ used, translation, rotation, scale }) =>
      used && (cubic(translation) || cubic(rotation) || cubic(scale) ||
        (rotation?.interpolation === "linear" && rotation.values.some((
          value,
          i,
        ) => value !== rotation.values[i % 4]))),
    );
  // The clock tolerance locates a transition. It cannot certify that
  // the angular excursion within a short continuous piece is small.
  const turns = links.some(({ used, rotation }) => used && rotation &&
    rotation.interpolation !== "step" && !constantClipTrack(rotation));
  let stretches: readonly IStretch[] = seconds.map(({ time, jumps }) => ({
    frame: read(time, jumps),
    middle: null,
    left: null,
    right: null,
    dirty: true,
  }));
  for (;;) {
    const frames: readonly IClipFrame[] = stretches.map(({ frame }) => frame);
    const rates: (IClipRate | undefined)[] = [];
    const rate = (index: number): IClipRate => {
      const known: IClipRate = rates[index] ??
        measureFrameRate(links, frames, index);
      rates[index] = known;
      return known;
    };
    const next: IStretch[] = [];
    // Track which indices in `next` had a neighbouring split so only split-adjacent stretches re-test.
    let splitPrev: boolean = false;
    stretches.forEach((stretch, index) => {
      const { frame } = stretch;
      const to: IClipFrame | undefined = frames[index + 1];
      const half: number = to ? (to.time - frame.time) / 2 : 0;
      const middle: number = frame.time + half;
      if (
        !to || frame.jumps || (!turns && half < error.time) || middle <= frame.time || middle >= to.time
      ) {
        stretch.dirty = false;
        next.push(stretch);
        splitPrev = false;
        return;
      }
      const misses = (sample: IClipFrame): boolean =>
        differs(links, numbers, frame, rate(index), sample, to, rate(index + 1), error);
      if (!stretch.dirty || !(
        misses(stretch.middle ??= read(middle, false)) ||
        (curved && (
          misses(stretch.left ??= read(frame.time + (middle - frame.time) / 2, false)) ||
          misses(stretch.right ??= read(middle + (to.time - middle) / 2, false))
        ))
      )) {
        stretch.dirty = splitPrev;
        next.push(stretch);
        splitPrev = false;
        return;
      }
      if (next.length > 0) next[next.length - 1]!.dirty = true;
      next.push(
        { frame, middle: stretch.left, left: null, right: null, dirty: true },
        { frame: stretch.middle, middle: stretch.right, left: null, right: null, dirty: true },
      );
      splitPrev = true;
    });
    if (next.length === stretches.length) return frames;
    stretches = next;
  }
}

/** An interval of the recording that begins at `frame`. */
interface IStretch {
  readonly frame: IClipFrame;
  middle: IClipFrame | null;
  left: IClipFrame | null;
  right: IClipFrame | null;
  dirty: boolean;
}

/** Whether the cubics between two samples miss a reading between them. */
function differs(
  links: readonly IClipLink[],
  numbers: readonly IClipNumber[],
  from: IClipFrame,
  fromRate: IClipRate,
  middle: IClipFrame,
  to: IClipFrame,
  toRate: IClipRate,
  error: IAutoMovieTolerance,
): boolean {
  const seconds: number = to.time - from.time;
  const at: number = middle.time - from.time;
  const read: Float64Array = joinClipNumbers(
    from.numbers,
    fromRate.numbers,
    to.numbers,
    toRate.numbers,
    seconds,
    at,
  );
  if (
    numbers.some((number, index) => Math.abs(read[index]! - middle.numbers[index]!) > number.error / 2)
  )
    return true;
  const places: Float64Array = joinClipNumbers(
    from.places,
    fromRate.places,
    to.places,
    toRate.places,
    seconds,
    at,
  );
  return links.some(({ used }, link) =>
    used && (
      V.distance(vectorAt(places, 3 * link), vectorAt(middle.places, 3 * link)) > error.distance / 2 ||
      M.degrees(Q.angle(
        joinClipTurns(
          quaternionAt(from.turns, 4 * link), vectorAt(fromRate.turning, 3 * link),
          quaternionAt(to.turns, 4 * link), vectorAt(toRate.turning, 3 * link), seconds, at,
        ),
        quaternionAt(middle.turns, 4 * link),
      )) > error.angle / 2
    ));
}
