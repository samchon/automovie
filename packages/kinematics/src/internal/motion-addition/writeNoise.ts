import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAdditionNoise,
} from "@automovie/interface";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { scalarPieces } from "./scalarPieces";
import { spanPieces } from "./spanPieces";

/**
 * Write smooth noise between -1 and 1 as pieces, exactly.
 *
 * Each part is a uniform cubic B-spline over numbers that lie evenly in [-1, 1) at whole steps
 * of time from second 0 on. A number follows from the seed, the part and the step alone, so a
 * second has the same noise whatever interval is asked. The four weights of a spline are never
 * negative and sum to 1, so it stays between its numbers, and its rate and its acceleration are
 * continuous. Every knot of a slower part is one of the fastest, so the sum is one cubic
 * between two of these.
 *
 * @returns The noise, or the number of pieces where it takes more than a curve may have.
 */
export function writeNoise(
  noise: AutoMovieResolvedNumbers<IAutoMovieStagingAdditionNoise>,
  begin: number,
  end: number,
): IAutoMovieStagedCurve | number {
  const { frequency, parts } = noise;
  // The largest grid stride is 2 to the power parts - 1. The next
  // binary exponent after 1023 is outside the representation.
  if (Number.isSafeInteger(parts) && parts > 0 && parts <= 1024) {
    const finest: number = frequency * AutoMovieGeometryMath.pow(2, parts - 1);
    const first: number = Math.floor(begin * finest);
    const last: number = Math.ceil(end * finest);
    // Check both products for grid index overflow before subtracting them.
    if (finest > 0 && Number.isSafeInteger(first) && Number.isSafeInteger(last)) {
      const count: number = Math.max(1, last - first);
      // Each cell needs four consecutive seed indices, including its right neighbours.
      if (Number.isSafeInteger(first + count + 2))
        return count <= MOST_PIECES
          ? writeGrid(noise, begin, end, finest, first, count)
          : count;
    }
  }
  return Infinity;
}

function writeGrid(
  { seed, frequency, parts }: AutoMovieResolvedNumbers<IAutoMovieStagingAdditionNoise>,
  begin: number,
  end: number,
  finest: number,
  first: number,
  count: number,
): IAutoMovieStagedCurve {
  const { restartCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const whole: number = 2 - AutoMovieGeometryMath.pow(2, 1 - parts);
  const sums: Float64Array = new Float64Array(4 * count);
  const [cell, moved]: readonly [Float64Array, Float64Array] = [
    new Float64Array(4),
    new Float64Array(4),
  ];
  for (let part: number = 0; part < parts; ++part) {
    const steps: number = AutoMovieGeometryMath.pow(2, parts - 1 - part);
    const speed: number = frequency * AutoMovieGeometryMath.pow(2, part);
    const size: number = AutoMovieGeometryMath.pow(2, -part) / whole / 6;
    let known: number | undefined;
    let a: number = 0;
    let b: number = 0;
    let c: number = 0;
    let d: number = 0;
    for (let index: number = 0; index < count; ++index) {
      const at: number = Math.floor((first + index) / steps);
      if (at !== known) {
        if (known !== undefined && at === known + 1) {
          a = b;
          b = c;
          c = d;
          d = 2 * AutoMovieGeometryMath.seededValue(NOISE, seed, part, at + 3) - 1;
        } else {
          a = 2 * AutoMovieGeometryMath.seededValue(NOISE, seed, part, at) - 1;
          b = 2 * AutoMovieGeometryMath.seededValue(NOISE, seed, part, at + 1) - 1;
          c = 2 * AutoMovieGeometryMath.seededValue(NOISE, seed, part, at + 2) - 1;
          d = 2 * AutoMovieGeometryMath.seededValue(NOISE, seed, part, at + 3) - 1;
        }
        known = at;
        cell[0] = size * (a + 4 * b + c);
        cell[1] = size * (3 * c - 3 * a) * speed;
        cell[2] = size * (3 * a - 6 * b + 3 * c) * speed * speed;
        cell[3] = size * (3 * b - a - 3 * c + d) * speed * speed * speed;
      }
      restartCubicPiece(
        moved,
        0,
        cell,
        0,
        (first + index - at * steps) / finest,
      );
      for (let power: number = 0; power < 4; ++power)
        sums[4 * index +
        power]! += moved[power]!;
    }
  }
  return spanPieces(
    scalarPieces(
      Array.from(
        { length: count + 1 },
        (_, index): number => (first + index) / finest,
      ),
      sums,
    ),
    begin,
    end,
  );
}

/** Tells the numbers of noise from other draws of the same seed. */
const NOISE: number = 0x6e6f6973;
