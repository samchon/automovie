import type { IAutoMovieVector3 } from "@automovie/interface";

import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { roundSegments } from "../model-form/roundSegments";
import { add, cross, dot, length, subtract } from "../vectors/vector3";
import { angleBetween } from "../vectors/vector3/angleBetween";
import type { IPreparedSweep } from "./IPreparedSweep";
import type { ISweepPlace } from "./ISweepPlace";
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

/** Shares of a stretch at which it is compared with its chords. A curve that turns both ways can cross its chord at its middle. */
const PROBES: readonly number[] = [0.25, 0.5, 0.75];

/**
 * Place the rings of a sweep or of any form with a ring at each place between its marks,
 * so that the triangles between two of them lie within the deviation of its walls.
 *
 * Divide each bend by its angle and bow first, then halve only where its lines and
 * diagonals keep to the form and a curved wall looks smooth. A diagonal lies off a
 * twisted wall although both of its ends lie on it.
 */
export function divideSweepRows(
  sweep: Pick<IPreparedSweep, "round" | "marks" | "place">,
  deviation: number,
): number[] {
  const read = (at: number): IRow => {
    const place: ISweepPlace = sweep.place(at);
    return { place, loops: place.loops.map((loop) => loop.map(place.lift)) };
  };
  const rows: number[] = [sweep.marks[0]!];
  const divide = (
    from: number,
    to: number,
    start: IRow,
    end: IRow,
    depth: number,
  ): void => {
    if (depth === 0) {
      rows.push(to);
      return;
    }
    const probes: IRow[] = PROBES.map((share) =>
      read(from + (to - from) * share),
    );
    const bent: boolean = sweep.round && dot(start.place.frame.normal, end.place.frame.normal) < TURN
      || (depth > HALVINGS - SMOOTHING && bends(start, probes[1]!, end));
    if (bent && depth === HALVINGS) {
      const count = firstDivision(start, probes, end, sweep.round, deviation);
      if (count > 2) {
        // Keep the same upper bound of 256 subintervals per marked stretch.
        let remaining = depth;
        for (let capacity = 1; capacity < count; capacity *= 2) --remaining;
        let left = from;
        let near = start;
        for (let k = 1; k <= count; ++k) {
          const right = k === count ? to : from + (to - from) * (k / count);
          if (right <= left) continue;
          const far = k === count
            ? end
            : 2 * k === count
              ? probes[1]!
              : read(right);
          divide(left, right, near, far, remaining);
          left = right;
          near = far;
        }
        return;
      }
    }
    if (
      bent ||
      probes.some((probe) => misses(start, probe, end, deviation)) ||
      twists(start, probes[1]!, end, deviation)
    ) {
      const middle: number = (from + to) / 2;
      if (middle <= from || middle >= to) {
        rows.push(to);
        return;
      }
      divide(from, middle, start, probes[1]!, depth - 1);
      divide(middle, to, probes[1]!, end, depth - 1);
    } else rows.push(to);
  };
  let start: IRow = read(rows[0]!);
  for (const [k, to] of sweep.marks.entries()) {
    if (k === 0) continue;
    const end: IRow = read(to);
    divide(sweep.marks[k - 1]!, to, start, end, HALVINGS);
    start = end;
  }
  return rows;
}

interface IRow {
  readonly place: ISweepPlace;
  readonly loops: readonly (readonly IAutoMovieVector3[])[];
}

/**
 * At the middle of a circular arc the two chords turn by half its angle,
 * and the bow is twice the radius times the squared sine of a quarter angle.
 * For other walls this is a first estimate only. The actual probes still
 * decide every remaining split. A mitre ends a stretch and has no smooth turn.
 */
function firstDivision(
  start: IRow,
  probes: readonly IRow[],
  end: IRow,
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
function bends(start: IRow, middle: IRow, end: IRow): boolean {
  return middle.loops.some((loop, l) => loop.some((point, j) =>
    angleBetween(subtract(point, start.loops[l]![j]!), subtract(end.loops[l]![j]!, point)) > BEND));
}

function misses(
  start: IRow,
  probe: IRow,
  end: IRow,
  deviation: number,
): boolean {
  return probe.loops.some((loop, l) => loop.some((point, j) =>
    measureChordMiss(point, start.loops[l]![j]!, end.loops[l]![j]!) > deviation));
}

/** Whether the middle of a diagonal stands off the wall, square to both diagonals. */
function twists(
  start: IRow,
  middle: IRow,
  end: IRow,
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
