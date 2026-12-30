import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { findRowByPlace } from "./findRowByPlace";
import { sampleSketchStation } from "./sampleSketchStation";

type Knot = readonly [course: number, row: number];

/**
 * Keep each measured section on a complete course between fixed trim rows.
 * Allocate distinct landmarks together, reserving space for every later
 * landmark before rounding to the nearest available course. A repeated
 * station occupies one course, even if two features name it.
 */
export function placeHumanTrunkRows(
  places: readonly number[],
  fixed: readonly Knot[],
  landmarks: readonly (number | undefined)[],
  notes: IAutoMovieConstructionDiagnostic[],
): Float64Array {
  const rows: Float64Array = new Float64Array(fixed.at(-1)![0] + 1);
  for (let i: number = 1; i < fixed.length; ++i) {
    const [first, low] = fixed[i - 1]!;
    const [last, high] = fixed[i]!;
    const start: number = sampleSketchStation(places, low);
    const end: number = sampleSketchStation(places, high);
    const interior: Set<number> = new Set();
    for (const place of landmarks)
      if (place !== undefined && place > start && place < end) interior.add(place);
    const available: number = last - first - 1;
    if (interior.size > available) notes.push({
      node: "trunk",
      contract: "each anatomical landmark has a separate section between trims",
      detail: `Only ${available} courses for ${interior.size} stations between ${start} and ${end}. Retained the first declared stations.`,
    });
    const selected: number[] = [...interior].slice(0, available).sort((a, b) => a - b);
    let previous: number = first;
    let from: number = start;
    rows[first] = low;
    for (let k: number = 0; k <= selected.length; ++k) {
      const to: number = selected[k] ?? end;
      const course: number = k === selected.length ? last : Math.max(previous + 1,
        Math.min(last - (selected.length - k), Math.round(first + (last - first) * (to - start) / (end - start))));
      for (let r: number = previous + 1; r < course; ++r)
        rows[r] = findRowByPlace(places, from + (to - from) * ((r - previous) / (course - previous)));
      rows[course] = course === last ? high : findRowByPlace(places, to);
      previous = course;
      from = to;
    }
  }
  return rows;
}
