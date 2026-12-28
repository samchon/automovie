import {
  AutoMovieGeometryAnimationChannelsOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IMeasuredTrack } from "./IMeasuredTrack";
import type { ITrackWitness } from "./ITrackWitness";
import { readTrackTurn } from "./readTrackTurn";

/**
 * Compare a channel of straight segments with its source where rounding moved its keys.
 *
 * Both curves are read at the union of their knots. Between successive knots
 * an affine vector difference has a convex norm, so its maximum occurs at a
 * knot. A turn and a sampled source receive no such proof.
 */
export function measureRetiming(track: IMeasuredTrack): ITrackWitness {
  const { width, start, seconds, keys, observed, times, data }: IMeasuredTrack = track;
  const turns: boolean = track.measure === "turn";
  const last: number = seconds.at(-1)! - start;
  const actual: number[] = new Array<number>(width);
  const expected: number[] = new Array<number>(width);
  let maximum: number = 0;
  let second: number = start;
  let i: number = 0;
  let j: number = 0;
  while (i < seconds.length || j < times.length) {
    const a: number = i < seconds.length ? seconds[i]! - start : Infinity;
    const b: number = j < times.length ? times[j]! : Infinity;
    const instant: number = Math.min(a, b);
    if (instant > last) break;
    const previous: number = Math.max(0, j - 1);
    const next: number = Math.min(j, times.length - 1);
    between(
      actual, data, width * previous, data, width * next,
      previous === next
        ? 0
        : (instant - times[previous]!) / (times[next]! - times[previous]!),
    );
    const residual: number =
      AutoMovieGeometryAnimationChannelsOperations.measureChannelDifference(
        track.measure,
        actual,
        reference(instant, a === instant),
      );
    if (residual > maximum) {
      maximum = residual;
      second = start + instant;
    }
    if (a === instant) ++i;
    if (b === instant) ++j;
  }
  return { maximum, second };

  function reference(instant: number, own: boolean): ArrayLike<number> {
    // A sampled source is compared with what it answered, never with a chord of two
    // answers. The film compiler has asked it for each instant to which a key moved,
    // and one that rounding carries past the end has the last value.
    if (track.law === "sampled") {
      const answer: ArrayLike<number> | undefined = own
        ? keys[i]
        : observed.get(start + instant);
      return answer === undefined ? keys.at(-1)! : answer;
    }
    const left: number = Math.max(0, i - 1);
    const right: number = Math.min(i, seconds.length - 1);
    const from: number = seconds[left]! - start;
    const to: number = seconds[right]! - start;
    between(
      expected, keys[left]!, 0, keys[right]!, 0,
      from === to ? 0 : (instant - from) / (to - from),
    );
    return expected;
  }

  function between(
    target: number[], a: ArrayLike<number>, x: number, b: ArrayLike<number>, y: number, ratio: number,
  ): void {
    if (turns) {
      const turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareArc(
        readTrackTurn(a, x),
        readTrackTurn(b, y),
      )(ratio);
      target[0] = turned.x;
      target[1] = turned.y;
      target[2] = turned.z;
      target[3] = turned.w;
    } else
      for (let k: number = 0; k < width; ++k)
        target[k] = a[x + k]! + ratio * (b[y + k]! - a[x + k]!);
  }
}
