import type { IAutoMovieVector3 } from "@automovie/interface";

import { add, cross, dot, length, subtract } from "../vectors/vector3";
import type { IPreparedSweep } from "./IPreparedSweep";
import type { ISweepPlace } from "./ISweepPlace";
import { measureChordMiss } from "./measureChordMiss";

/** Halvings that divide the way between two marks into at most 256 parts. */
const HALVINGS: number = 8;

/** Least cosine between the planes of two rings, 20 degrees apart: below that a drawn bend looks broken. */
const TURN: number = 0.9396926207859084;

/** Shares of a stretch at which it is compared with its chords. A curve that turns both ways can cross its chord at its middle. */
const PROBES: readonly number[] = [0.25, 0.5, 0.75];

interface IRow {
  readonly place: ISweepPlace;
  readonly loops: readonly (readonly IAutoMovieVector3[])[];
}

/**
 * Place the rings of a sweep, so that the triangles between two of them lie within the
 * deviation of its walls.
 *
 * Each stretch between two marks is halved until its lines along the spine and its
 * diagonals keep to the form. A diagonal lies off a twisted wall although both of its
 * ends lie on it.
 */
export function divideSweepRows(sweep: IPreparedSweep, deviation: number): number[] {
  const read = (at: number): IRow => {
    const place: ISweepPlace = sweep.place(at);
    return { place, loops: place.loops.map((loop) => loop.map(place.lift)) };
  };
  const rows: number[] = [sweep.marks[0]!];
  const divide = (from: number, to: number, start: IRow, end: IRow, depth: number): void => {
    const probes: IRow[] = PROBES.map((share) => read(from + (to - from) * share));
    const bent: boolean = sweep.round && dot(start.place.frame.normal, end.place.frame.normal) < TURN;
    if (depth > 0 && (bent || probes.some((probe) => misses(start, probe, end, deviation)) || twists(start, probes[1]!, end, deviation))) {
      const middle: number = (from + to) / 2;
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

function misses(start: IRow, probe: IRow, end: IRow, deviation: number): boolean {
  return probe.loops.some((loop, l) => loop.some((point, j) =>
    measureChordMiss(point, start.loops[l]![j]!, end.loops[l]![j]!) > deviation));
}

/** Whether the middle of a diagonal stands off the wall, square to both diagonals. */
function twists(start: IRow, middle: IRow, end: IRow, deviation: number): boolean {
  return middle.loops.some((loop, l) => loop.some((point, j) => {
    const next: number = (j + 1) % loop.length;
    const [near, far]: [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]] = [start.loops[l]!, end.loops[l]!];
    const square: IAutoMovieVector3 = cross(subtract(far[j]!, near[next]!), subtract(far[next]!, near[j]!));
    const gap: IAutoMovieVector3 = subtract(add(point, loop[next]!), add(far[j]!, near[next]!));
    return Math.abs(dot(gap, square)) / 2 > deviation * length(square);
  }));
}
