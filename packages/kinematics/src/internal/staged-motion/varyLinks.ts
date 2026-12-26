import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { locatePiece } from "./locatePiece";
import { wayOver } from "./wayOver";

const RADIAN: number = Math.PI / 180;

/** Part of the whole way of a component by which a way between two knots is widened (matches `wayOver.ts`). */
const WAY_ROUNDING: number = 1 / 1099511627776;

/**
 * Bound how far each link moves against its carrier between two seconds: metres of its
 * slides, radians of its turns, and metres from its origin to the point about which it
 * turns.
 *
 * Every number is a way and not a distance of ends, so a joint that goes and comes back
 * is not taken for one at rest. The axes of a joint act one after the other, so their ways
 * add. The place and the attitude of a root, or of a link that came off, have a second
 * bound from their greatest rates, and the lesser counts.
 *
 * Uses precomputed per-stretch variation and prefix-area tables on `ICurveTrack` and shares
 * one `(first, last)` binary search per multi-component track so queries allocate zero objects.
 *
 * @param out Three numbers for each link, all of them written.
 */
export function varyLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <= to) === false)
    throw new RangeError(`The movement from ${from} to ${to} s was asked, whose end lies before its begin.`);
  out.fill(0);
  if (from === to) return;
  for (let b: number = 0; b < bodies.length; ++b) {
    const body: ITravelBody = bodies[b]!;
    const { rig, curves, first, coordinates, parted } = body;
    const hasParted: boolean = parted.size > 0;
    const links = rig.links;
    const coords = rig.coordinates;
    for (let number: number = 0; number < links.length; ++number) {
      const link = links[number]!;
      const at: number = 3 * (first + number);
      const root = number === 0 ? body : hasParted ? parted.get(number) : undefined;
      if (root !== undefined) {
        const { place, attitude } = root;
        const pCount: number = place.stretches.length;
        if (pCount > 0) {
          const pFirst: number = locatePiece(place.knots, pCount, from, "right");
          const pLast: number = locatePiece(place.knots, pCount, to, "left");
          const pWays: number = sumWaysSpan(place, pFirst, pLast, from, to);
          out[at] = pWays === 0
            ? 0
            : Math.min(pWays, sumRatesSpan(place, pFirst, pLast, from, to, false));
        }
        const aCount: number = attitude.stretches.length;
        if (aCount > 0) {
          const aFirst: number = locatePiece(attitude.knots, aCount, from, "right");
          const aLast: number = locatePiece(attitude.knots, aCount, to, "left");
          const aTurn: number = turnOfWaysSpan(attitude, aFirst, aLast, from, to);
          out[at + 1] = aTurn === 0
            ? 0
            : Math.min(aTurn, sumRatesSpan(attitude, aFirst, aLast, from, to, true));
        }
        continue;
      }
      const cEnd: number = link.first + link.count;
      for (
        let coordinate: number = link.first;
        coordinate < cEnd;
        ++coordinate
      ) {
        const track: ICurveTrack | null = coordinates[coordinate] ?? null;
        const way: number =
          track !== null && track.stretches.length > 0 && track.moved[track.stretches.length] !== 0
            ? wayOver(track, 0, from, to)
            : 0;
        if (coords[coordinate]!.motion !== "slide") {
          if (way !== 0) out[at + 1] = out[at + 1]! + RADIAN * way;
          continue;
        }
        if (way !== 0) out[at] = out[at]! + way;
        if (out[at + 1]! > 0)
          out[at + 2] = out[at + 2]! + (track !== null ? greatestSize(track, from, to) : Math.abs(curves.still[coordinate]!));
      }
    }
  }
}

function wayOverSpan(
  { width, knots, stretches, ways, moved }: ICurveTrack,
  component: number,
  first: number,
  last: number,
  from: number,
  to: number,
): number {
  const count: number = stretches.length;
  const totalIdx: number = width * count + component;
  if (moved[totalIdx] === 0) return 0;
  const firstBase: number = width * first + component;
  const lastEnd: number = width * (last + 1) + component;
  if (moved[lastEnd] === moved[firstBase]) return 0;
  const offset: number = 4 * component;
  if (first === last) {
    const start: number = knots[first]!;
    return AutoMovieGeometryCubicPieceOperations.cubicTravel(
      stretches[first]!.coefficients,
      offset,
      from - start,
      to - start,
    );
  }
  const low: number = firstBase + width;
  const high: number = width * last + component;
  const head: number = moved[low] === moved[firstBase]
    ? 0
    : AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretches[first]!.coefficients,
        offset,
        from - knots[first]!,
        knots[first + 1]! - knots[first]!,
      );
  const whole: number = moved[high] === moved[low]
    ? 0
    : ways[high]! - ways[low]! + WAY_ROUNDING * ways[totalIdx]!;
  const tail: number = moved[lastEnd] === moved[high]
    ? 0
    : AutoMovieGeometryCubicPieceOperations.cubicTravel(
        stretches[last]!.coefficients,
        offset,
        0,
        to - knots[last]!,
      );
  return head + whole + tail;
}

function sumWaysSpan(
  track: ICurveTrack,
  first: number,
  last: number,
  from: number,
  to: number,
): number {
  let sum: number = 0;
  const width: number = track.width;
  for (let component: number = 0; component < width; ++component)
    sum += wayOverSpan(track, component, first, last, from, to);
  return sum;
}

/** O(1) sum of `seconds * maxRate1` given pre-located `(first, last)` indices. */
function sumRatesSpan(
  track: ICurveTrack,
  first: number,
  rawLast: number,
  from: number,
  to: number,
  isAttitude: boolean,
): number {
  const { knots } = track;
  const rates: Float64Array = isAttitude ? track.attRate1! : track.maxRate1;
  const prefix: Float64Array = isAttitude ? track.prefixAttRate1Area! : track.prefixRate1Area;
  const last: number = rawLast < first ? first : rawLast;
  if (first === last) {
    const begin: number = Math.max(from, knots[first]!);
    const end: number = Math.min(to, knots[first + 1]!);
    return Math.max(0, end - begin) * rates[first]!;
  }
  const firstSeconds: number = Math.max(0, knots[first + 1]! - Math.max(from, knots[first]!));
  const lastSeconds: number = Math.max(0, Math.min(to, knots[last + 1]!) - knots[last]!);
  const middleArea: number = prefix[last]! - prefix[first + 1]!;
  return firstSeconds * rates[first]! + middleArea + lastSeconds * rates[last]!;
}

/**
 * The turn of an attitude from the ways of its four numbers, reusing pre-located `(first, last)`.
 */
function turnOfWaysSpan(
  track: ICurveTrack,
  first: number,
  rawLast: number,
  from: number,
  to: number,
): number {
  const way: number = sumWaysSpan(track, first, rawLast, from, to);
  if (way === 0) return 0;
  const norms: Float64Array = track.quatNorm0!;
  const last: number = rawLast < first ? first : rawLast;
  let length: number = 0;
  for (let i: number = first; i <= last; ++i)
    if (norms[i]! > length) length = norms[i]!;
  return length > way ? (2 * way) / (length - way) : Infinity;
}

/** The greatest size of the one value of a track using precomputed `maxVal`. */
function greatestSize(track: ICurveTrack, from: number, to: number): number {
  const count: number = track.stretches.length;
  if (count === 0) return 0;
  const { knots, maxVal } = track;
  const first: number = locatePiece(knots, count, from, "right");
  const last: number = Math.max(first, locatePiece(knots, count, to, "left"));
  let most: number = 0;
  for (let i: number = first; i <= last; ++i)
    if (maxVal[i]! > most) most = maxVal[i]!;
  return most;
}
