import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICurveStretch } from "../least-work/ICurveStretch";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveVariation } from "../least-work/curveVariation";
import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { stretchesOver } from "./stretchesOver";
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
 * @param out Three numbers for each link, all of them written.
 */
export function varyLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <=
    to) === false)
    throw new RangeError(`The movement from ${from} to ${to} s was asked, whose end lies before its begin.`);
  out.fill(0);
  if (from === to) return;
  for (const body of bodies) {
    const { rig, curves, first, coordinates, parted } = body;
    for (const [number, link] of rig.links.entries()) {
      const at: number = 3 * (first + number);
      const root = number === 0 ? body : parted.get(number);
      if (root) {
        const { place, attitude } = root;
        out[at] = Math.min(
          sumWays(place, from, to),
          sumRates(place, from, to, curveVariation),
        );
        out[at + 1] = Math.min(
          turnOfWays(attitude, from, to),
          sumRates(attitude, from, to, attitudeVariation),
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
        if (out[at +
          1]! > 0)
          out[at +
          2]! += track ? greatestSize(track, from, to) : Math.abs(curves.still[coordinate]!);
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

/** The sum over all parts of their length times the greatest first rate on each. */
function sumRates(
  track: ICurveTrack,
  from: number,
  to: number,
  bound: (stretch: ICurveStretch) => Float64Array,
): number {
  return stretchesOver(track, from, to).reduce(
    (sum, stretch) => sum + stretch.seconds * bound(stretch)[1]!,
    0,
  );
}

/**
 * The turn of an attitude from the ways of its four numbers. They are brought to unit
 * length after they are read, so the turn is at most twice their way over their least
 * length, and that is at least any of their lengths less the way.
 */
function turnOfWays(track: ICurveTrack, from: number, to: number): number {
  const way: number = sumWays(track, from, to);
  if (way === 0) return 0;
  const length: number = stretchesOver(track, from, to).reduce(
    (most, { coefficients }) =>
      Math.max(
        most,
        AutoMovieGeometryMath.hypot(
          coefficients[0]!,
          coefficients[4]!,
          coefficients[8]!,
          coefficients[12]!,
        ),
      ),
    0,
  );
  return length > way ? (2 * way) / (length - way) : Infinity;
}

/** The greatest size of the one value of a track. */
function greatestSize(track: ICurveTrack, from: number, to: number): number {
  return stretchesOver(track, from, to).reduce(
    (most, stretch) => Math.max(most, curveVariation(stretch)[0]!),
    0,
  );
}
