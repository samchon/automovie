import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { locatePiece } from "./locatePiece";

const RADIAN: number = Math.PI / 180;

/**
 * Bound how fast each link moves against its carrier between two seconds: speed and
 * acceleration of its slides in metres, and `o` and `o'` of its turns in radians.
 *
 * The second derivative of the link's rotation is at most `o' + o²`. For a swing `o'` alone
 * is no bound of the turning acceleration. Axes that act one after the other add.
 *
 * Uses precomputed per-stretch bounds on `ICurveTrack` with zero allocations.
 *
 * @param out Four numbers for each link, all of them written.
 */
export function bendLinks(
  bodies: readonly ITravelBody[],
  from: number,
  to: number,
  out: Float64Array,
): void {
  if ((from <= to) === false)
    throw new RangeError(`The speeds from ${from} to ${to} s were asked, whose end lies before its begin.`);
  out.fill(0);
  for (const body of bodies) {
    const { rig, first, coordinates, parted } = body;
    for (let number: number = 0; number < rig.links.length; ++number) {
      const link = rig.links[number]!;
      const at: number = 4 * (first + number);
      const root = number === 0 ? body : parted.get(number);
      if (root) {
        writeMaxPair(root.place, from, to, false, out, at);
        writeMaxPair(root.attitude, from, to, true, out, at + 2);
        continue;
      }
      let swingSpeed: number = 0;
      let swingBend: number = 0;
      for (
        let coordinate: number = link.first;
        coordinate < link.first + link.count;
        ++coordinate
      ) {
        const track: ICurveTrack | null = coordinates[coordinate] ?? null;
        const { motion } = rig.coordinates[coordinate]!;
        let speed: number = 0;
        let bend: number = 0;
        if (track !== null) {
          const count: number = track.stretches.length;
          if (count > 0) {
            const firstIdx: number = locatePiece(track.knots, count, from, "right");
            const lastIdx: number = Math.max(firstIdx, locatePiece(track.knots, count, to, "left"));
            const { maxRate1, maxRate2 } = track;
            for (let i: number = firstIdx; i <= lastIdx; ++i) {
              if (maxRate1[i]! > speed) speed = maxRate1[i]!;
              if (maxRate2[i]! > bend) bend = maxRate2[i]!;
            }
          }
        }
        if (motion === "swing-x") {
          swingSpeed = speed;
          swingBend = bend;
          continue;
        }
        // Both parts of a swing are one rotation vector.
        if (motion === "swing-y") {
          speed = AutoMovieGeometryMath.hypot(speed, swingSpeed);
          bend = AutoMovieGeometryMath.hypot(bend, swingBend);
        }
        const [begin, unit]: readonly [number, number] = motion === "slide"
          ? [at, 1]
          : [at + 2, RADIAN];
        out[begin]! += unit * speed;
        out[begin + 1]! += unit * bend;
      }
    }
  }
}

function writeMaxPair(
  track: ICurveTrack,
  from: number,
  to: number,
  isAttitude: boolean,
  out: Float64Array,
  offset: number,
): void {
  const count: number = track.stretches.length;
  if (count === 0) {
    out[offset] = 0;
    out[offset + 1] = 0;
    return;
  }
  const { knots } = track;
  const r1: Float64Array = isAttitude ? track.attRate1! : track.maxRate1;
  const r2: Float64Array = isAttitude ? track.attRate2! : track.maxRate2;
  const first: number = locatePiece(knots, count, from, "right");
  const last: number = Math.max(first, locatePiece(knots, count, to, "left"));
  let s1: number = 0;
  let s2: number = 0;
  for (let i: number = first; i <= last; ++i) {
    if (r1[i]! > s1) s1 = r1[i]!;
    if (r2[i]! > s2) s2 = r2[i]!;
  }
  out[offset] = s1;
  out[offset + 1] = s2;
}
