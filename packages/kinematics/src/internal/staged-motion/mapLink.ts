import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ILinkMaps } from "./ILinkMaps";
import { matrixSize } from "./matrixSize";

const { hypot } = AutoMovieGeometryMath;
const RADIAN: number = Math.PI / 180;

/**
 * Write a link at both ends of a section as maps of its points, from two sweeps with velocities.
 *
 * Uses one contiguous Float64Array slab with nonoverlapping 12-number slices and indexed loops.
 * When `boxesOnly` is true, skips unused middle-rate, spin, and change maps.
 */
export function mapLink(
  begin: AutoMovieKinematicsTreeSweep.ISweep,
  end: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
  seconds: number,
  boxesOnly: boolean = false,
): ILinkMaps {
  if (seconds === 0) {
    if (boxesOnly) {
      const slab: Float64Array = new Float64Array(24);
      const first: Float64Array = slab.subarray(0, 12);
      const last: Float64Array = slab.subarray(12, 24);
      writePlace(begin, link, first);
      writePlace(end, link, last);
      return {
        seconds,
        places: [first, last],
        rates: [],
        spins: [],
        changes: [],
      };
    }
    const slab: Float64Array = new Float64Array(48);
    const first: Float64Array = slab.subarray(0, 12);
    const last: Float64Array = slab.subarray(12, 24);
    const leaves: Float64Array = slab.subarray(24, 36);
    const comes: Float64Array = slab.subarray(36, 48);
    writePlace(begin, link, first);
    writePlace(end, link, last);
    writeRate(begin, link, first, leaves);
    writeRate(end, link, last, comes);
    return {
      seconds,
      places: [first, last],
      rates: [leaves, comes],
      spins: [spinOf(begin, link), spinOf(end, link)],
      changes: [],
    };
  }

  const third: number = seconds / 3;
  if (boxesOnly) {
    const slab: Float64Array = new Float64Array(72);
    const first: Float64Array = slab.subarray(0, 12);
    const p1: Float64Array = slab.subarray(12, 24);
    const p2: Float64Array = slab.subarray(24, 36);
    const last: Float64Array = slab.subarray(36, 48);
    const leaves: Float64Array = slab.subarray(48, 60);
    const comes: Float64Array = slab.subarray(60, 72);
    writePlace(begin, link, first);
    writePlace(end, link, last);
    writeRate(begin, link, first, leaves);
    writeRate(end, link, last, comes);
    for (let at: number = 0; at < 12; ++at) {
      p1[at] = first[at]! + third * leaves[at]!;
      p2[at] = last[at]! - third * comes[at]!;
    }
    return {
      seconds,
      places: [first, p1, p2, last],
      rates: [],
      spins: [],
      changes: [],
    };
  }

  const slab: Float64Array = new Float64Array(108);
  const first: Float64Array = slab.subarray(0, 12);
  const p1: Float64Array = slab.subarray(12, 24);
  const p2: Float64Array = slab.subarray(24, 36);
  const last: Float64Array = slab.subarray(36, 48);
  const leaves: Float64Array = slab.subarray(48, 60);
  const middle: Float64Array = slab.subarray(60, 72);
  const comes: Float64Array = slab.subarray(72, 84);
  const change0: Float64Array = slab.subarray(84, 96);
  const change1: Float64Array = slab.subarray(96, 108);
  writePlace(begin, link, first);
  writePlace(end, link, last);
  writeRate(begin, link, first, leaves);
  writeRate(end, link, last, comes);
  for (let at: number = 0; at < 12; ++at) {
    const f: number = first[at]!;
    const l: number = last[at]!;
    const lv: number = leaves[at]!;
    const cv: number = comes[at]!;
    p1[at] = f + third * lv;
    p2[at] = l - third * cv;
    const m: number = (l - f) / third - lv - cv;
    middle[at] = m;
    change0[at] = (2 * (m - lv)) / seconds;
    change1[at] = (2 * (cv - m)) / seconds;
  }
  return {
    seconds,
    places: [first, p1, p2, last],
    rates: [leaves, middle, comes],
    spins: [spinOf(begin, link), matrixSize(middle), spinOf(end, link)],
    changes: [change0, change1],
  };
}

function writePlace(
  { frames }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
  out: Float64Array,
): void {
  const at: number = 7 * link;
  const x: number = frames[at + 3]!;
  const y: number = frames[at + 4]!;
  const z: number = frames[at + 5]!;
  const w: number = frames[at + 6]!;
  out[0] = 1 - 2 * (y * y + z * z);
  out[1] = 2 * (x * y - z * w);
  out[2] = 2 * (x * z + y * w);
  out[3] = frames[at]!;
  out[4] = 2 * (x * y + z * w);
  out[5] = 1 - 2 * (x * x + z * z);
  out[6] = 2 * (y * z - x * w);
  out[7] = frames[at + 1]!;
  out[8] = 2 * (x * z - y * w);
  out[9] = 2 * (y * z + x * w);
  out[10] = 1 - 2 * (x * x + y * y);
  out[11] = frames[at + 2]!;
}

/** The rate of a map: each column of its matrix turns with the link. */
function writeRate(
  { velocities }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
  place: Float64Array,
  out: Float64Array,
): void {
  const at: number = 6 * link;
  const x: number = RADIAN * velocities![at + 3]!;
  const y: number = RADIAN * velocities![at + 4]!;
  const z: number = RADIAN * velocities![at + 5]!;
  for (let column: number = 0; column < 3; ++column) {
    const a: number = place[column]!;
    const b: number = place[4 + column]!;
    const c: number = place[8 + column]!;
    out[column] = y * c - z * b;
    out[4 + column] = z * a - x * c;
    out[8 + column] = x * b - y * a;
  }
  out[3] = velocities![at]!;
  out[7] = velocities![at + 1]!;
  out[11] = velocities![at + 2]!;
}

function spinOf(
  { velocities }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
): number {
  const at: number = 6 * link + 3;
  return RADIAN *
    hypot(velocities![at]!, velocities![at + 1]!, velocities![at + 2]!);
}
