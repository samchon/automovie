import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { rangeBound } from "./rangeBound";
import { trackSpan } from "./trackSpan";
import { wayOver } from "./wayOver";

const RADIAN: number = Math.PI / 180;

/** Write travel over a positive span into the link's zeroed slots. */
export function varyLink(
  body: ITravelBody,
  number: number,
  from: number,
  to: number,
  out: Float64Array,
): void {
  const { rig, curves, first, coordinates, parted } = body;
  const hasParted: boolean = parted.size > 0;
  const links = rig.links;
  const coords = rig.coordinates;
  const link = links[number]!;
  const at: number = 3 * (first + number);
  const root = number === 0 ? body : hasParted ? parted.get(number) : undefined;
  if (root !== undefined) {
    const { place, attitude } = root;
    const pCount: number = place.stretches.length;
    if (pCount > 0) {
      const { first: pFirst, last: pLast } = trackSpan(place, from, to);
      const pWays: number = sumWaysSpan(place, pFirst, pLast, from, to);
      out[at] = pWays === 0
        ? 0
        : Math.min(pWays, sumRatesSpan(place, pFirst, pLast, from, to, false));
    }
    const aCount: number = attitude.stretches.length;
    if (aCount > 0) {
      const { first: aFirst, last: aLast } = trackSpan(attitude, from, to);
      const aTurn: number = turnOfWaysSpan(attitude, aFirst, aLast, from, to);
      out[at + 1] = aTurn === 0
        ? 0
        : Math.min(aTurn, sumRatesSpan(attitude, aFirst, aLast, from, to, true));
    }
    return;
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
      out[at +
        2] =
        out[at +
        2]! + (track !== null ? greatestSize(track, from, to) : Math.abs(curves.still[coordinate]!));
  }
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
    sum += wayOver(track, component, from, to, first, last);
  return sum;
}

/** Clip both ends and use only the covered interior stretches. */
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
  const last: number = rawLast < first ? first : rawLast;
  if (first === last) {
    const begin: number = Math.max(from, knots[first]!);
    const end: number = Math.min(to, knots[first + 1]!);
    const area: number = Math.max(0, end - begin) * rates[first]!;
    return area >= 0 ? area + 8 * (Number.EPSILON * area + Number.MIN_VALUE) : Infinity;
  }
  const firstSeconds: number = Math.max(
    0,
    knots[first + 1]! - Math.max(from, knots[first]!),
  );
  const lastSeconds: number = Math.max(
    0,
    Math.min(to, knots[last + 1]!) - knots[last]!,
  );
  const middleArea: number = rangeBound(track, track.area, first + 1, last, true);
  const area: number = firstSeconds * rates[first]! + middleArea + lastSeconds * rates[last]!;
  return area >= 0 ? area + 8 * (Number.EPSILON * area + Number.MIN_VALUE) : Infinity;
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
  // At an actual point of the query, each absolute component is a
  // lower bound on the norm. Allow for the roundoff of Horner evaluation,
  // including the subtraction giving the local time.
  const u: number = from - track.knots[first]!;
  const c: Float64Array = track.stretches[first]!.coefficients;
  let length: number = 0;
  for (let i: number = 0; i < 16; i += 4) {
    const a: number = c[i]!;
    const b: number = c[i + 1]!;
    const d: number = c[i + 2]!;
    const e: number = c[i + 3]!;
    const value: number = a + u * (b + u * (d + u * e));
    const scale: number = Math.abs(a) + u * (Math.abs(b) + u * (Math.abs(d) + u * Math.abs(e)));
    const lower: number = Math.abs(value) - 16 * (Number.EPSILON * scale + Number.MIN_VALUE);
    if (lower > length) length = lower;
  }
  return length > way ? (2 * way) / (length - way) : Infinity;
}

/** The greatest size of the one value of a track using precomputed `maxVal`. */
function greatestSize(track: ICurveTrack, from: number, to: number): number {
  const count: number = track.stretches.length;
  if (count === 0) return 0;
  const { maxVal } = track;
  const { first, last: end } = trackSpan(track, from, to);
  const last: number = Math.max(first, end);
  return rangeBound(track, maxVal, first, last + 1);
}
