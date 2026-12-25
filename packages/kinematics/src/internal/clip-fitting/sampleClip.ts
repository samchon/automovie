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
import { joinClipNumbers } from "./joinClipNumbers";
import { joinClipTurns } from "./joinClipTurns";
import { measureFrameRate } from "./measureFrameRate";

/**
 * Read the recording at its own seconds and between them until cubics through the samples
 * follow it.
 *
 * An interval is halved while its middle is off by more than half of an error at any
 * link that is read, and never into parts shorter than the error of time. A dense recording gets nothing here, and one with a key in each
 * second as many samples as its own interpolation needs.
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
  let stretches: readonly IStretch[] = seconds.map(({ time, jumps }) => ({
    frame: read(time, jumps),
    middle: null,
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
      if (!to || frame.jumps || half < error.time) {
        next.push({ frame, middle: stretch.middle, dirty: false });
        splitPrev = false;
        return;
      }
      if (!stretch.dirty) {
        next.push({ frame, middle: stretch.middle, dirty: splitPrev });
        splitPrev = false;
        return;
      }
      stretch.middle ??= read(frame.time + half, false);
      if (
        !differs(links, numbers, frame, rate(index), stretch.middle, to, rate(index + 1), error)
      ) {
        next.push({ frame, middle: stretch.middle, dirty: splitPrev });
        splitPrev = false;
        return;
      }
      // Splitting invalidates this stretch's two children plus its immediate left and right neighbours.
      if (next.length > 0) next[next.length - 1]!.dirty = true;
      next.push(
        { frame, middle: null, dirty: true },
        { frame: stretch.middle, middle: null, dirty: true },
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
  dirty: boolean;
}

/** Whether the cubics between two samples miss the one in their middle. */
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
