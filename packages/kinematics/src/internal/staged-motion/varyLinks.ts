import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { locatePiece } from "./locatePiece";
import { wayOver } from "./wayOver";

const RADIAN: number = Math.PI / 180;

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
 * Uses precomputed per-stretch variation and prefix-area tables on `ICurveTrack` so queries
 * allocate zero objects.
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
  for (const body of bodies) {
    const { rig, curves, first, coordinates, parted } = body;
    for (let number: number = 0; number < rig.links.length; ++number) {
      const link = rig.links[number]!;
      const at: number = 3 * (first + number);
      const root = number === 0 ? body : parted.get(number);
      if (root) {
        const { place, attitude } = root;
        out[at] = Math.min(
          sumWays(place, from, to),
          sumRates(place, from, to, false),
        );
        out[at + 1] = Math.min(
          turnOfWays(attitude, from, to),
          sumRates(attitude, from, to, true),
        );
        continue;
      }
      for (
        let coordinate: number = link.first;
        coordinate < link.first + link.count;
        ++coordinate
      ) {
        const track: ICurveTrack | null = coordinates[coordinate] ?? null;
        const way: number = track ? wayOver(track, 0, from, to) : 0;
        if (rig.coordinates[coordinate]!.motion !== "slide") {
          out[at + 1]! += RADIAN * way;
          continue;
        }
        out[at]! += way;
        if (out[at + 1]! > 0)
          out[at + 2]! += track ? greatestSize(track, from, to) : Math.abs(curves.still[coordinate]!);
      }
    }
  }
}

function sumWays(track: ICurveTrack, from: number, to: number): number {
  let sum: number = 0;
  for (let component: number = 0; component < track.width; ++component)
    sum += wayOver(track, component, from, to);
  return sum;
}

/** O(log K) sum of `seconds * maxRate1` using precomputed prefix sums (zero allocations). */
function sumRates(
  track: ICurveTrack,
  from: number,
  to: number,
  isAttitude: boolean,
): number {
  const count: number = track.stretches.length;
  if (count === 0) return 0;
  const { knots } = track;
  const rates: Float64Array = isAttitude ? track.attRate1! : track.maxRate1;
  const prefix: Float64Array = isAttitude ? track.prefixAttRate1Area! : track.prefixRate1Area;
  const first: number = locatePiece(knots, count, from, "right");
  const last: number = Math.max(first, locatePiece(knots, count, to, "left"));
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
 * The turn of an attitude from the ways of its four numbers. They are brought to unit
 * length after they are read, so the turn is at most twice their way over their least
 * length, and that is at least any of their lengths less the way.
 */
function turnOfWays(track: ICurveTrack, from: number, to: number): number {
  const way: number = sumWays(track, from, to);
  if (way === 0) return 0;
  const count: number = track.stretches.length;
  if (count === 0) return Infinity;
  const { knots } = track;
  const norms: Float64Array = track.quatNorm0!;
  const first: number = locatePiece(knots, count, from, "right");
  const last: number = Math.max(first, locatePiece(knots, count, to, "left"));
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
