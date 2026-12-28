import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieVector3,
} from "@automovie/interface";

import { roundSegments } from "../model-form/roundSegments";
import { subtract } from "../vectors/vector3";
import { angleBetween } from "../vectors/vector3/angleBetween";
import { measureChordMiss } from "./measureChordMiss";

/** Most columns that a turn alone may ask for, since a true corner never becomes gentle. */
const TURNING: number = 64;

/** Most columns of a loop. */
const MOST: number = 512;

/** Most radians between two sides, below the angle from which a drawn edge is sharp. */
const TURN: number = Math.PI / 9;

/**
 * Count the points round curved loops that are joined point by point, so that the sides
 * lie within the deviation of every one of them.
 *
 * The count is a multiple of the curves' own spans and of four, which keeps their
 * joints and their width and height. A side misses its curve by the square of its
 * length, which leads from one count to the next.
 */
export function countSweepColumns(
  curves: readonly IAutoMovieParameterizeSweepSection.IResult[],
  deviation: number,
): number {
  const spans: number = curves[0]!.segments;
  const step: number = spans % 4 === 0 ? spans : 4 * spans;
  const round = (count: number): number => step * Math.ceil(count / step);
  // With no radius yet, start with the angular requirement and keep each quarter.
  let count: number = round(roundSegments(0, 360));
  while (count < MOST) {
    const { miss, turn } = readSides(curves, count);
    const asked: number = miss > deviation
      ? count * Math.sqrt(miss / deviation)
      : turn > TURN && count < TURNING
        ? count + 1
        : count;
    if (asked <= count) break;
    count = Math.max(count + step, round(Math.min(MOST, asked)));
  }
  return count;
}

function readSides(
  curves: readonly IAutoMovieParameterizeSweepSection.IResult[],
  count: number,
): { readonly miss: number; readonly turn: number } {
  let miss: number = 0;
  let turn: number = 0;
  for (const { point } of curves) {
    const at = (k: number): IAutoMovieVector3 => {
      const { x, y }: IAutoMovieSweepSection.IPoint = point(k / count);
      return { x, y, z: 0 };
    };
    const p0: IAutoMovieVector3 = at(0);
    const p1: IAutoMovieVector3 = at(1);
    let from: IAutoMovieVector3 = p0;
    let to: IAutoMovieVector3 = p1;
    for (let k: number = 0; k < count; ++k) {
      const beyond: IAutoMovieVector3 =
        k + 2 === count ? p0 : k + 2 === count + 1 ? p1 : at(k + 2);
      const chordMiss: number = measureChordMiss(at(k + 0.5), from, to);
      if (chordMiss > miss) miss = chordMiss;
      const bend: number = angleBetween(subtract(to, from), subtract(beyond, to));
      if (bend > turn) turn = bend;
      from = to;
      to = beyond;
    }
  }
  return { miss, turn };
}
