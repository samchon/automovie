/**
 * Edges of the physical rows in the anatomical drawing.
 *
 * A path has no last-to-first edge. Rows on the two sides of a closed
 * opening use distinct vertex IDs even when their positions coincide.
 */
export function humanRailEdges(
  count: number,
  boundaries: Readonly<Record<string, Int32Array>>,
  open: ReadonlySet<string>,
): ReadonlyMap<number, string> {
  const edges: Map<number, string> = new Map();
  for (const [name, row] of Object.entries(boundaries)) {
    const end: number = row.length - (open.has(name) ? 1 : 0);
    for (let i: number = 0; i < end; ++i) {
      const a: number = row[i]!, b: number = row[(i + 1) % row.length]!;
      const key: number = Math.min(a, b) * count + Math.max(a, b);
      if (!edges.has(key)) edges.set(key, name);
    }
  }
  return edges;
}
