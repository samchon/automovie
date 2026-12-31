import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

type Knot = readonly [course: number, station: number];

/**
 * Keep each measured section on a complete course between fixed trim rows.
 * Allocate distinct landmarks together, reserving space for every later
 * landmark before rounding to the nearest available course. A repeated
 * station occupies one course, even if two features name it. Keep the
 * result in bone stations until the two neighbouring rails are blended.
 */
export function placeHumanTrunkRows(
  fixed: readonly Knot[],
  landmarks: readonly (number | undefined)[],
  notes: IAutoMovieConstructionDiagnostic[],
): number[] {
  const rows: number[] = new Array<number>(fixed.at(-1)![0] + 1);
  for (let i: number = 1; i < fixed.length; ++i) {
    const [first, start] = fixed[i - 1]!;
    const [last, end] = fixed[i]!;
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
    // The last course enters the join. Leave one exposed sample above
    // the last tape for the neck tangent whenever every tape still fits.
    const reserve: number = last === rows.length - 1 && selected.length < available ? 1 : 0;
    let previous: number = first;
    let from: number = start;
    rows[first] = start;
    for (let k: number = 0; k <= selected.length; ++k) {
      const to: number = selected[k] ?? end;
      const course: number = k === selected.length ? last : Math.max(previous + 1,
        Math.min(last - reserve - (selected.length - k), Math.round(first + (last - first) * (to - start) / (end - start))));
      for (let r: number = previous + 1; r < course; ++r)
        rows[r] = from + (to - from) * ((r - previous) / (course - previous));
      rows[course] = to;
      previous = course;
      from = to;
    }
  }
  return rows;
}
