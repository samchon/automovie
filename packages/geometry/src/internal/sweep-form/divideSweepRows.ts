import type { IAutoMovieVector3 } from "@automovie/interface";

import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { roundSegments } from "../model-form/roundSegments";
import { add, cross, dot, length, subtract } from "../vectors/vector3";
import { angleBetween } from "../vectors/vector3/angleBetween";
import type { IPreparedSweep } from "./IPreparedSweep";
import type { ISweepPlace } from "./ISweepPlace";
import type { ISweepRow } from "./ISweepRow";
import { measureChordMiss } from "./measureChordMiss";

/** Halvings that divide the way between two marks into at most 256 parts. */
const HALVINGS: number = 8;

/** Least cosine between the planes of two rings, 20 degrees apart: below that a drawn bend looks broken. */
const TURN: number = 0.9396926207859084;

/**
 * Most radians between the two halves of a stretch of a wall. The lines of two stretches
 * then turn by 20 degrees at most, below the angle from which a drawn edge is sharp.
 */
const BEND: number = Math.PI / 18;

/** Halvings that a turn alone may ask for: 16 parts for a half circle. A wall that stands still or folds never becomes gentle. */
const SMOOTHING: number = 4;

/** Share of a stretch within which two places are one. Divisions of it by different numbers differ in their last digits. */
const SAME: number = 1e-9;

/**
 * Place rings between the marks of a sweep or loft.
 *
 * Divide a bend by its angle and bow, then refine where the wall bends too
 * sharply or a probe misses its chord or diagonal. The cubic through the ends
 * and quarters also checks for travel beyond either end between probes.
 * These checks do not bound an arbitrary wall between probes. Refinement
 * stops at 256 intervals per marked stretch or when the midpoint rounds to an end.
 *
 * The quarters of a stretch are the middles of its halves and go down with them, so
 * every place is read once, and the rings are told as they were read.
 */
export function divideSweepRows(
  sweep: Pick<IPreparedSweep, "round" | "marks" | "place">,
  deviation: number,
): ISweepRow[] {
  const read = (at: number): ISweepRow => {
    const place: ISweepPlace = sweep.place(at);
    return { at, place, loops: place.loops.map((loop) => loop.map(place.lift)) };
  };
  /** The row at a share of a stretch, from those that are read already if it is among them. */
  const pick = (known: readonly ISweepRow[], start: ISweepRow, end: ISweepRow, share: number): ISweepRow => {
    const span: number = end.at - start.at;
    const at: number = start.at + span * share;
    return known.find((row) => Math.abs(row.at - at) <= SAME * span) ?? read(at);
  };
  const first: ISweepRow = read(sweep.marks[0]!);
  const rows: ISweepRow[] = [first];
  const divide = (
    start: ISweepRow,
    end: ISweepRow,
    known: readonly ISweepRow[],
    depth: number,
  ): void => {
    if (depth === 0) {
      rows.push(end);
      return;
    }
    const middle: ISweepRow = pick(known, start, end, 0.5);
    if (middle.at <= start.at || middle.at >= end.at) {
      rows.push(end);
      return;
    }
    let quarters: readonly [ISweepRow, ISweepRow] | undefined;
    const quarter = (): readonly [ISweepRow, ISweepRow] =>
      (quarters ??= [pick(known, start, end, 0.25), pick(known, start, end, 0.75)]);
    const bent: boolean = sweep.round && dot(start.place.frame.normal, end.place.frame.normal) < TURN
      || (depth > HALVINGS - SMOOTHING && bends(start, middle, end));
    if (bent && depth === HALVINGS) {
      const probes: readonly ISweepRow[] = [quarter()[0], middle, quarter()[1]];
      const count: number = firstDivision(start, probes, end, sweep.round, deviation);
      if (count > 2) {
        // Keep the same upper bound of 256 subintervals per marked stretch.
        let remaining: number = depth;
        for (let capacity = 1; capacity < count; capacity *= 2) --remaining;
        let near: ISweepRow = start;
        for (let k: number = 1; k <= count; ++k) {
          const far: ISweepRow = k === count ? end : pick(probes, start, end, k / count);
          if (far.at <= near.at) continue;
          divide(near, far, probes, remaining);
          near = far;
        }
        return;
      }
    }
    if (
      bent ||
      misses(start, middle, end, deviation) ||
      twists(start, middle, end, deviation) ||
      quarter().some((probe) => misses(start, probe, end, deviation)) ||
      overruns(start, quarter(), end, deviation)
    ) {
      divide(start, middle, quarters ?? known, depth - 1);
      divide(middle, end, quarters ?? known, depth - 1);
    } else rows.push(end);
  };
  let start: ISweepRow = first;
  for (const to of sweep.marks.slice(1)) {
    const end: ISweepRow = read(to);
    divide(start, end, [], HALVINGS);
    start = end;
  }
  return rows;
}

/**
 * At the middle of a circular arc the two chords turn by half its angle,
 * and the bow is twice the radius times the squared sine of a quarter angle.
 * For other walls this is a first estimate only. The actual probes still
 * decide every remaining split. A mitre ends a stretch and has no smooth turn.
 */
function firstDivision(
  start: ISweepRow,
  probes: readonly ISweepRow[],
  end: ISweepRow,
  round: boolean,
  deviation: number,
): number {
  const middle = probes[1]!;
  const limit = 1 << HALVINGS;
  let count = round
    ? roundSegments(
        0,
        angleBetween(start.place.frame.normal, end.place.frame.normal) * (180 / Math.PI),
      )
    : 1;
  for (const [l, loop] of middle.loops.entries()) {
    for (const [j, point] of loop.entries()) {
      const a = start.loops[l]![j]!, b = end.loops[l]![j]!;
      const first = subtract(point, a), last = subtract(b, point);
      const half = angleBetween(first, last);
      if (half <= BEND) continue;
      // On a circular arc of at most one revolution, the chord to a
      // quarter cannot exceed the chord to the middle from the same end.
      // A wall near the centre of a bend can double back instead. Divide
      // that turn locally with the existing probes, as for an inflection.
      const left = subtract(probes[0]!.loops[l]![j]!, a);
      const right = subtract(b, probes[2]!.loops[l]![j]!);
      if (
        dot(left, left) > dot(first, first) ||
        dot(right, right) > dot(last, last)
      )
        continue;
      const sine = sinBinary64(half / 2);
      const bow = measureChordMiss(point, a, b);
      // Even the finest chord misses by at least bow / limit².
      if (bow >= deviation * limit * limit) return limit;
      const radius = bow / (2 * sine * sine);
      count =
        Math.max(count, roundSegments(radius, half * (360 / Math.PI), { within: deviation }));
    }
  }
  return Math.min(count, limit);
}

/** Whether a wall turns too far between the two halves of a stretch. */
function bends(start: ISweepRow, middle: ISweepRow, end: ISweepRow): boolean {
  return middle.loops.some((loop, l) => loop.some((point, j) =>
    angleBetween(subtract(point, start.loops[l]![j]!), subtract(end.loops[l]![j]!, point)) > BEND));
}

function misses(
  start: ISweepRow,
  probe: ISweepRow,
  end: ISweepRow,
  deviation: number,
): boolean {
  return probe.loops.some((loop, l) => loop.some((point, j) =>
    measureChordMiss(point, start.loops[l]![j]!, end.loops[l]![j]!) > deviation));
}

/**
 * Whether the cubic through both ends and both quarters of a line of the wall runs past an end.
 *
 * A line can pass an end and return between consecutive probes.
 */
function overruns(
  start: ISweepRow,
  [early, late]: readonly [ISweepRow, ISweepRow],
  end: ISweepRow,
  deviation: number,
): boolean {
  return early.loops.some((loop, l) => loop.some((point, j) => {
    const from: IAutoMovieVector3 = start.loops[l]![j]!;
    const chord: IAutoMovieVector3 = subtract(end.loops[l]![j]!, from);
    const size: number = length(chord);
    if (size === 0) return false;
    const along = (place: IAutoMovieVector3): number => dot(subtract(place, from), chord) / size;
    const near: number = along(point);
    const far: number = along(late.loops[l]![j]!);
    // End slopes of the cubic interpolating 0, near, far and size at 0, 1/4, 3/4 and 1.
    const first: number = 8 * near - (8 * far) / 3 + size;
    const last: number = 8 * (size - far) - (8 * (size - near)) / 3 + size;
    return retreat(first, last, size) > deviation || retreat(last, first, size) > deviation;
  }));
}

/**
 * How far a cubic from zero to a positive length travels behind its start.
 *
 * Dividing by t gives first (1-t)² + (3 size - last) t (1-t) + size t².
 * Even with a positive departure slope this can be negative between two
 * turns. For a nonnegative first term, compare the middle coefficient
 * with the geometric mean of the outer coefficients before solving.
 */
function retreat(first: number, last: number, size: number): number {
  const middle: number = 3 * size - last;
  if (first >= 0 && (middle >= 0 || middle * middle <= 4 * first * size)) return 0;
  const second: number = middle - 2 * first;
  const third: number = first + last - 2 * size;
  // Take the root where the slope increases through zero, avoiding cancellation.
  const root: number = Math.sqrt(second * second - 3 * third * first);
  const turn: number = second < 0 ? (root - second) / (3 * third) : -first / (second + root);
  return -turn * (first + turn * (second + turn * third));
}

/** Whether the middle of a diagonal stands off the wall, square to both diagonals. */
function twists(
  start: ISweepRow,
  middle: ISweepRow,
  end: ISweepRow,
  deviation: number,
): boolean {
  return middle.loops.some((loop, l) =>
    loop.some((point, j) => {
      const next: number = (j + 1) % loop.length;
      const [near, far]: [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]] = [
        start.loops[l]!,
        end.loops[l]!,
      ];
      const square: IAutoMovieVector3 = cross(
        subtract(far[j]!, near[next]!),
        subtract(far[next]!, near[j]!),
      );
      const gap: IAutoMovieVector3 = subtract(
        add(point, loop[next]!),
        add(far[j]!, near[next]!),
      );
      return Math.abs(dot(gap, square)) / 2 > deviation * length(square);
    }),
  );
}
