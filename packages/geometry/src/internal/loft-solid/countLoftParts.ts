import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { LOFT_READING_MISS } from "./LOFT_READING_MISS";

/**
 * Count the parts between two sketch points in which samples hold a loft.
 *
 * A reading follows the normals of the three samples around it, so it bends with the
 * surface. With the samples on a circle of radius r it misses a surface of curvature k
 * by k^3 r^4 / 8, and by up to c r^3 / 11 where the curvature changes by c along the
 * way. The parts are the fewest that keep both below a share of the detail, and at least
 * two where the sketch points stand farther apart than two details. Samples that are added
 * never stand closer than that, but four parts still follow a quarter turn.
 *
 * @param lines What runs side by side through this interval.
 */
export function countLoftParts(
  detail: number,
  lines: readonly ILine[],
): number {
  const longest: number = Math.max(...lines.map(({ length }) => length));
  // The lines along and round share what a reading may miss.
  const allowance: number = LOFT_READING_MISS * detail / 2;
  // Where sketch points stand closer than that, half of an interval already follows it, and the whole one often does.
  if (longest <= 2 * detail)
    return lines.every((line) => missOf(line, 1) <= allowance) ? 1 : 2;
  const most: number = Math.max(4, Math.ceil(longest / (2 * detail)));
  let parts: number = 2;
  for (const line of lines)
    while (parts < most && missOf(line, parts) > allowance) ++parts;
  return parts;
}

/** The most that a reading between samples misses along a line of so many parts. */
function missOf({ length, bends, across }: ILine, parts: number): number {
  if (length === 0) return 0;
  if (bends === null) return Infinity;
  const [start, end]: [number, number] = [
    hypotBinary64(...bends[0]),
    hypotBinary64(...bends[1]),
  ];
  const facing: number = bends[0][0] * bends[1][0] +
    bends[0][1] * bends[1][1] +
    bends[0][2] * bends[1][2];
  const bend: number = Math.max(start, end);
  // Even on a circle the cubic changes its curvature by half a step of its fourth derivative.
  const change: number = (Math.abs(facing < 0 ? start + end : start - end) +
    Math.abs(across[0] - across[1])) / length +
    length * bend * bend * bend / 2;
  const radius: number = length / parts / Math.SQRT2;
  return radius * radius * radius * (bend * bend * bend * radius / 8 + change / 11);
}

/** A line of a loft from one sketch point to the next, along the loft or round it. */
interface ILine {
  readonly length: number;
  /** Curvature vectors at both ends. Null where the line ends in a tip or a point that sketches share. */
  readonly bends: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] | null;
  /** Curvatures at both ends of the lines that cross this one there. */
  readonly across: readonly [number, number];
}
