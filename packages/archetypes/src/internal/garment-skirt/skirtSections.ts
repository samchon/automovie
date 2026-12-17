import {
  AutoMovieCoreGarmentWearer,
  AutoMovieCorePlanarHull,
} from "@automovie/core";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Intersect the selected stationary triangles with horizontal planes.
 * Retain the original vertices between stations too, so a prominence between
 * rows cannot disappear from the support bound. Coordinates are waist-local.
 */
export function skirtSections(
  wearer: IAutoMovieGarmentWearer,
  waist: IAutoMovieVector3,
  levels: readonly number[],
  points: number[],
): IAutoMovieVector2[][] | null {
  const { positions, indices, accepts } = wearer;
  const count: number = positions.length / 3;
  if (!Number.isSafeInteger(count * count) || !Number.isInteger(count) ||
      !Number.isInteger(indices.length / 3) || !indices.length) return null;
  const active: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    if (!Number.isFinite(positions[3 * i]) || !Number.isFinite(positions[3 * i + 1]) ||
        !Number.isFinite(positions[3 * i + 2])) return null;
    active[i] = !accepts || accepts(i) ? 1 : 0;
  }
  let rows: Uint32Array | undefined;
  try {
    rows =
      AutoMovieCoreGarmentWearer.rows(wearer, (i: number): boolean => active[i] === 1);
  } catch {
    return null;
  }
  if (rows)
    for (let i: number = 0; i < count; ++i) active[i] = active[rows[i]!]!;
  const cuts: IAutoMovieVector2[][] = levels.map((): IAutoMovieVector2[] => []);
  // Compute a single plane in the skin frame. Subtracting the waist
  // from each vertex instead can miss a station coincident with a ring,
  // leaving nearly duplicate crossings on the incident diagonals.
  const heights: number[] = levels.map(
    (drop: number): number => waist.y - drop,
  );
  const ceiling: number = -levels.at(-1)!;
  const floor: number = -levels.at(-2)!;
  const edges: Set<number> = new Set();
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (active[a] === undefined || active[b] === undefined || active[c] === undefined ||
        a === b || b === c || c === a) return null;
    if (((active[a]! | active[b]! | active[c]!) & 1) === 0) continue;
    retain(a);
    retain(b);
    retain(c);
    intersect(a, b);
    intersect(b, c);
    intersect(c, a);
  }
  function retain(v: number): void {
    if (active[v]! >= 2) return;
    active[v]! += 2;
    const y: number = positions[3 * v + 1]! - waist.y;
    if (y >= floor && y <= ceiling)
      points.push(positions[3 * v]! - waist.x, y, positions[3 * v + 2]! - waist.z);
  }
  function intersect(a: number, b: number): void {
    const key: number = Math.min(a, b) * count + Math.max(a, b);
    if (edges.has(key)) return;
    edges.add(key);
    const h: number = positions[3 * a + 1]!;
    const k: number = positions[3 * b + 1]!;
    if (h === k) return;
    for (let i: number = 0; i < levels.length; ++i) {
      const t: number = (heights[i]! - h) / (k - h);
      if (t >= 0 && t <= 1) cuts[i]!.push({
        x: (1 - t) * positions[3 * a]! + t * positions[3 * b]! - waist.x,
        y: (1 - t) * positions[3 * a + 2]! + t * positions[3 * b + 2]! - waist.z,
      });
    }
  }
  const hull = AutoMovieCorePlanarHull.prepareVertices("y", "x");
  return cuts.map((points: IAutoMovieVector2[]): IAutoMovieVector2[] =>
    hull(points),
  );
}
