/**
 * The closed edge loops of a set of left-out cells: the cell edges no other
 * left-out cell shares, chained into loops of vertices.
 *
 * @param cells Cells as corner vertices in ring order, quads or triangles.
 */
export function humanBodySurfaceLoftBoundaryLoops(
  cells: readonly (readonly number[])[],
): number[][] {
  // Edges of the left-out region: cell edges no other left-out cell shares.
  const count: Map<string, [number, number, number]> = new Map();
  for (const c of cells)
    for (let e: number = 0; e < c.length; e++) {
      const a: number = c[e]!;
      const b: number = c[(e + 1) % c.length]!;
      const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
      const seen = count.get(key);
      count.set(key, [a, b, (seen?.[2] ?? 0) + 1]);
    }
  const next: Map<number, number[]> = new Map();
  for (const [a, b, k] of count.values()) {
    if (k !== 1) continue;
    next.set(a, [...(next.get(a) ?? []), b]);
    next.set(b, [...(next.get(b) ?? []), a]);
  }

  // Closed loops of those edges.
  const loops: number[][] = [];
  const used: Set<number> = new Set();
  for (const startVertex of next.keys()) {
    if (used.has(startVertex)) continue;
    const loop: number[] = [startVertex];
    used.add(startVertex);
    let previous: number = -1;
    let current: number = startVertex;
    for (;;) {
      const candidates: number[] = (next.get(current) ?? []).filter(
        (v: number): boolean => v !== previous,
      );
      const v: number | undefined = candidates.find(
        (x: number): boolean => !used.has(x) || x === startVertex,
      );
      if (v === undefined || v === startVertex) break;
      loop.push(v);
      used.add(v);
      previous = current;
      current = v;
    }
    loops.push(loop);
  }
  return loops;
}
