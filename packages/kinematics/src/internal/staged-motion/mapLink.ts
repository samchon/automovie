import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ILinkMaps } from "./ILinkMaps";
import { matrixSize } from "./matrixSize";

const RADIAN: number = Math.PI / 180;

/** Write a link at both ends of a section as maps of its points, from two sweeps with velocities. */
export function mapLink(
  begin: AutoMovieKinematicsTreeSweep.ISweep,
  end: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
  seconds: number,
): ILinkMaps {
  const [first, last] = [placeOf(begin, link), placeOf(end, link)];
  const [leaves, comes] = [rateOf(begin, link, first), rateOf(end, link, last)];
  const spins: readonly [number, number] = [
    spinOf(begin, link),
    spinOf(end, link),
  ];
  if (seconds === 0)
    return { seconds, places: [first, last], rates: [leaves, comes], spins, changes: [] };
  const third: number = seconds / 3;
  const middle: Float64Array = first.map(
    (one, at) => (last[at]! - one) / third - leaves[at]! - comes[at]!,
  );
  return {
    seconds,
    places: [
      first,
      first.map((one, at) => one + third * leaves[at]!),
      last.map((one, at) => one - third * comes[at]!),
      last,
    ],
    rates: [leaves, middle, comes],
    spins: [spins[0], matrixSize(middle), spins[1]],
    changes: [
      middle.map((one, at) => (2 * (one - leaves[at]!)) / seconds),
      comes.map((one, at) => (2 * (one - middle[at]!)) / seconds),
    ],
  };
}

function placeOf(
  { frames }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
): Float64Array {
  const at: number = 7 * link;
  const [x, y, z, w] = [
    frames[at + 3]!,
    frames[at + 4]!,
    frames[at + 5]!,
    frames[at + 6]!,
  ];
  return Float64Array.of(
    1 - 2 * (y * y + z * z),
    2 * (x * y - z * w),
    2 * (x * z + y * w),
    frames[at]!,
    2 * (x * y + z * w),
    1 - 2 * (x * x + z * z),
    2 * (y * z - x * w),
    frames[at + 1]!,
    2 * (x * z - y * w),
    2 * (y * z + x * w),
    1 - 2 * (x * x + y * y),
    frames[at + 2]!,
  );
}

/** The rate of a map: each column of its matrix turns with the link. */
function rateOf(
  { velocities }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
  place: Float64Array,
): Float64Array {
  const at: number = 6 * link;
  const [x, y, z] = [
    RADIAN * velocities![at + 3]!,
    RADIAN * velocities![at + 4]!,
    RADIAN * velocities![at + 5]!,
  ];
  const rate: Float64Array = new Float64Array(12);
  for (let column: number = 0; column < 3; ++column) {
    const [a, b, c] = [place[column]!, place[4 + column]!, place[8 + column]!];
    rate[column] = y * c - z * b;
    rate[4 + column] = z * a - x * c;
    rate[8 + column] = x * b - y * a;
  }
  for (let axis: number = 0; axis < 3; ++axis)
    rate[4 * axis +
    3] = velocities![at +
    axis]!;
  return rate;
}

function spinOf(
  { velocities }: AutoMovieKinematicsTreeSweep.ISweep,
  link: number,
): number {
  const at: number = 6 * link + 3;
  return RADIAN *
    AutoMovieGeometryMath.hypot(velocities![at]!, velocities![at + 1]!, velocities![at + 2]!);
}
