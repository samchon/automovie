import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseTrack } from "./ILooseTrack";

/** A material point divides its piece by rest length, even when the cord stretches. */
export function followGrip(
  cord: IAutoMovieRigLooseCord,
  blocks: readonly ILooseSpan[],
  curve: IAutoMovieStagedCurve,
): NonNullable<ILooseTrack["slide"]> {
  const { rest, closed } = cord;
  const count = rest.length / 3;
  const pieces = closed ? count : count - 1;
  const lengths = new Float64Array(pieces + 1);
  for (let a = 0; a < pieces; ++a) {
    const b = (a + 1) % count;
    lengths[a + 1] = lengths[a]! + AutoMovieGeometryMath.hypot(
      rest[3 * b]! - rest[3 * a]!,
      rest[3 * b + 1]! - rest[3 * a + 1]!,
      rest[3 * b + 2]! - rest[3 * a + 2]!,
    );
  }
  const value = new Float64Array(1);
  const speed = new Float64Array(1);
  const ends = new Map<number, readonly [ILooseTrack["sites"], ILooseTrack["sites"]]>();
  let spans: ILooseSpan["block"][] | undefined;
  return (block, second, side) => {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, speed, 0);
    const distance = value[0]!;
    // At a vertex each side has its own direction, even when the hand
    // moves back toward the start. Beyond either end the grip is still.
    const toward = side === "right" ? speed[0]! : -speed[0]!;
    let a = 0;
    let high = pieces - 1;
    while (a < high) {
      const middle = (a + high) >>> 1;
      const end = lengths[middle + 1]!;
      if (end < distance || (end === distance && toward > 0)) a = middle + 1;
      else high = middle;
    }
    const size = lengths[a + 1]! - lengths[a]!;
    const fraction = size > 0 ? (distance - lengths[a]!) / size : 0;
    const share = Math.max(0, Math.min(1, fraction));
    const moving = (fraction > 0 || (fraction === 0 && toward > 0)) &&
      (fraction < 1 || (fraction === 1 && toward < 0));
    const rate = size > 0 && moving ? speed[0]! / size : 0;
    let pair = ends.get(a);
    if (!pair) {
      // Include both vertices at either end to get the same neighbourhood.
      const b = (a + 1) % count;
      spans ??= blocks.map(({ block }) => block);
      const followed = AutoMovieGeometryLooseSiteOperations.followLooseSites(
        cord,
        [
          { points: [{ index: a, weight: 1 }, { index: b, weight: 0 }] },
          { points: [{ index: a, weight: 0 }, { index: b, weight: 1 }] },
        ],
        spans,
      );
      pair = [followed[0]!, followed[1]!];
      ends.set(a, pair);
    }
    const left = pair[0][block];
    const right = pair[1][block];
    if (!left || !right || left.points.length !== right.points.length ||
      left.points.some((point, i) => point !== right.points[i])) return null;
    const mix = (x: Float64Array, y: Float64Array) =>
      x.map((v, i) => v + share * (y[i]! - v));
    return {
      site: {
        ...left,
        weights: mix(left.weights, right.weights),
        tangent: left.tangent && right.tangent ? mix(left.tangent, right.tangent) : null,
      },
      rates: left.weights.map((v, i) => rate * (right.weights[i]! - v)),
    };
  };
}
