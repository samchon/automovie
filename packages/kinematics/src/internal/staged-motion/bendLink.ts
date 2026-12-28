import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ICurveTrack } from "./ICurveTrack";
import type { ITravelBody } from "./ITravelBody";
import { rangeBound } from "./rangeBound";
import { trackSpan } from "./trackSpan";

const RADIAN: number = Math.PI / 180;

/** Write rate bounds over an ordered span into the link's zeroed slots. */
export function bendLink(
  body: ITravelBody,
  number: number,
  from: number,
  to: number,
  out: Float64Array,
): void {
  const { rig, first, coordinates, parted } = body;
  const link = rig.links[number]!;
  const at: number = 4 * (first + number);
  const root = number === 0 ? body : parted.get(number);
  if (root) {
    writeMaxPair(root.place, from, to, false, out, at);
    writeMaxPair(root.attitude, from, to, true, out, at + 2);
    return;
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
        const { first: firstIdx, last } = trackSpan(track, from, to);
        const lastIdx: number = Math.max(firstIdx, last);
        const { maxRate1, maxRate2 } = track;
        speed = rangeBound(track, maxRate1, firstIdx, lastIdx + 1);
        bend = rangeBound(track, maxRate2, firstIdx, lastIdx + 1);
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
  const r1: Float64Array = isAttitude ? track.attRate1! : track.maxRate1;
  const r2: Float64Array = isAttitude ? track.attRate2! : track.maxRate2;
  const { first, last: end } = trackSpan(track, from, to);
  const last: number = Math.max(first, end);
  out[offset] = rangeBound(track, r1, first, last + 1);
  out[offset + 1] = rangeBound(track, r2, first, last + 1);
}
