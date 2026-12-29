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
  minimum: number = 2,
): number {
  let longest: number = 0;
  for (let i: number = 0; i < lines.length; ++i) {
    const len: number = lines[i]!.length;
    if (len > longest) longest = len;
  }
  // The lines along and round share what a reading may miss.
  const allowance: number = LOFT_READING_MISS * detail / 2;
  // Where sketch points stand closer than that, half of an interval already follows it, and the whole one often does.
  if (longest <= 2 * detail) {
    for (let i: number = 0; i < lines.length; ++i) {
      if (missOf(lines[i]!, 1) > allowance) return 2;
    }
    return 1;
  }
  const most: number = Math.max(4, Math.ceil(longest / (2 * detail)));
  let parts: number = Math.min(most, Math.max(2, minimum));
  for (let i: number = 0; i < lines.length && parts < most; ++i) {
    const line: ILine = lines[i]!;
    const length: number = line.length;
    if (length === 0) continue;
    if (line.bends === null) {
      parts = most;
      break;
    }
    // Hoist norms, facing and curvature-change rate once per visited line.
    const b0: AutoMovieVector3Tuple = line.bends[0];
    const b1: AutoMovieVector3Tuple = line.bends[1];
    const start: number = hypotBinary64(b0[0], b0[1], b0[2]);
    const end: number = hypotBinary64(b1[0], b1[1], b1[2]);
    const facing: number = b0[0] * b1[0] + b0[1] * b1[1] + b0[2] * b1[2];
    const bend: number = Math.max(start, end);
    const bendCube: number = bend * bend * bend;
    const change: number = (Math.abs(facing < 0 ? start + end : start - end) +
      Math.abs(line.across[0] - line.across[1])) / length +
      length * bendCube / 2;
    const evalMiss = (count: number): number => {
      const radius: number = length / count / Math.SQRT2;
      return radius * radius * radius * (bendCube * radius / 8 + change / 11);
    };
    if (evalMiss(parts) <= allowance) continue;
    // Small linear prefix avoids extra search work on increments of 1.
    if (parts + 1 >= most || evalMiss(parts + 1) <= allowance) {
      parts = Math.min(most, parts + 1);
      continue;
    }
    // Exponentially bracket the first passing integer up to `most`, then bisect.
    let lo: number = parts + 1;
    let step: number = 2;
    let hi: number = Math.min(most, lo + step);
    while (hi < most && evalMiss(hi) > allowance) {
      lo = hi;
      step *= 2;
      hi = Math.min(most, lo + step);
    }
    if (hi === most && evalMiss(most) > allowance) {
      parts = most;
      break;
    }
    while (lo + 1 < hi) {
      const mid: number = lo + Math.floor((hi - lo) / 2);
      if (evalMiss(mid) > allowance) lo = mid;
      else hi = mid;
    }
    parts = hi;
  }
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
