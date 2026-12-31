import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

/** Coordinate tolerance in millimetres for certifying a sketch's exact reflection across x = 0. */
const MIRROR_TOLERANCE: number = 1e-6;

/**
 * Find the same reflection on every section, including the sharp edges.
 * A pole can supply several coincident candidates. Use the first complete
 * correspondence, never just the first match on the collapsed section.
 * The returned phase is in fractional columns, before chord addressing.
 */
export function humanSketchReflection(
  sketch: AutoMovieGeometryLoftAssembly.ISketch,
): { readonly kind: "ring"; readonly phase: number } | { readonly kind: "sweep" } | undefined {
  const { start, end, rows, corners, turns } = sketch;
  if (!rows.length || !rows[0]!.length) return undefined;
  const reflected = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
  ): boolean =>
    Math.abs(a[0] + b[0]) <= MIRROR_TOLERANCE &&
    Math.abs(a[1] - b[1]) <= MIRROR_TOLERANCE &&
    Math.abs(a[2] - b[2]) <= MIRROR_TOLERANCE;
  const rowTurns = new Map<number, Set<number>>();
  for (const turn of turns ?? []) {
    let points = rowTurns.get(turn.row);
    if (!points) rowTurns.set(turn.row, points = new Set());
    for (const p of turn.points) points.add(p);
  }
  if ((!start || Math.abs(start[0]) <= MIRROR_TOLERANCE) &&
      (!end || Math.abs(end[0]) <= MIRROR_TOLERANCE)) {
    const first = rows[0]!;
    const m = first.length;
    const edges = new Set(corners);
    for (let offset = 0; offset < m; ++offset) {
      if (!reflected(first[0]!, first[offset]!)) continue;
      const mate = (i: number): number => (offset + m - i) % m;
      const paired = (set: ReadonlySet<number>): boolean => {
        for (const i of set) if (i < 0 || i >= m || !set.has(mate(i))) return false;
        return true;
      };
      if (!paired(edges) || !Array.from(rowTurns.values()).every(paired)) continue;
      if (rows.every((row) => row.length === m &&
          row.every((point, i) => mate(i) < i || reflected(point, row[mate(i)]!))))
        return { kind: "ring", phase: offset / m };
    }
  }
  // A sweep reflects station order, not the angular coordinate.
  if ((start || end) && (!start || !end || !reflected(start, end))) return undefined;
  for (let i = 0; 2 * i < rows.length; ++i) {
    const a = rows[i]!, b = rows[rows.length - 1 - i]!;
    if (a.length !== b.length || !a.every((point, j) => reflected(point, b[j]!))) return undefined;
  }
  for (const [r, points] of rowTurns) {
    const other = rowTurns.get(rows.length - 1 - r);
    if (!other) return undefined;
    for (const p of points) if (!other.has(p)) return undefined;
  }
  return { kind: "sweep" };
}
