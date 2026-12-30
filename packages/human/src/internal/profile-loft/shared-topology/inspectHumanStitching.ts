import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

/**
 * Trace the physical sheet before chart duplication. For each outgoing
 * edge, cross its opposite and turn to the next edge of that triangle.
 * A complete circle must visit exactly the incident corners of that site.
 * Blind linings and the two contact rows leave the sphere characteristic
 * unchanged. Equal coordinates never identify two physical vertices.
 */
export function inspectHumanStitching(
  count: number,
  indices: Uint32Array,
  notes: IAutoMovieConstructionDiagnostic[],
  rails?: ReadonlyMap<number, string>,
): void {
  const head: Int32Array = new Int32Array(count).fill(-1);
  const degree: Uint32Array = new Uint32Array(count);
  const mate: Int32Array = new Int32Array(indices.length).fill(-1);
  const edges: Map<number, number> = new Map();
  const roots: Int32Array = Int32Array.from({ length: count }, (_, i) => i);
  const root = (v: number): number => {
    while (roots[v] !== v) {
      roots[v] = roots[roots[v]!]!;
      v = roots[v]!;
    }
    return v;
  };
  let components: number = count;
  let repeated: number = 0;
  let same: number = 0;
  const next = (i: number): number => i % 3 === 2 ? i - 2 : i + 1;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[next(i)]!;
    head[a] = i;
    degree[a]! += 1;
    const key: number = Math.min(a, b) * count + Math.max(a, b);
    const first: number | undefined = edges.get(key);
    if (first === undefined) {
      edges.set(key, i);
      const left: number = root(a);
      const right: number = root(b);
      if (left !== right) {
        roots[right] = left;
        --components;
      }
    } else if (mate[first] !== -1) ++repeated;
    else {
      if (indices[first] === a) ++same;
      mate[i] = first;
      mate[first] = i;
    }
  }
  let open: number = 0;
  for (const i of edges.values()) if (mate[i] === -1) ++open;
  let links: number = 0;
  let witness: number = -1;
  for (let v: number = 0; v < count; ++v) {
    const start: number = head[v]!;
    let i: number = start;
    let visited: number = 0;
    while (i >= 0 && indices[i] === v && visited < degree[v]!) {
      ++visited;
      const other: number = mate[i]!;
      i = other < 0 ? -1 : next(other);
      if (i === start) break;
    }
    if (start >= 0 && i === start && visited === degree[v]) continue;
    if (witness < 0) witness = v;
    ++links;
  }
  const characteristic: number = count - edges.size + indices.length / 3;
  if (rails) {
    const absent: string[] = [];
    for (const [edge, name] of rails) {
      const i: number | undefined = edges.get(edge);
      if (i !== undefined && mate[i] !== -1 && indices[i] !== indices[mate[i]!]) continue;
      absent.push(`${name} (${Math.floor(edge / count)}, ${edge % count})`);
    }
    if (absent.length) notes.push({
      node: "skin", contract: "each anatomical rail is shared in opposite directions",
      detail: `${absent.length} missing or misoriented rail edges: ${absent.join(", ")}.`,
    });
  }
  if (components !== 1 || open || repeated || same || links || characteristic !== 2)
    notes.push({
      node: "skin",
      contract: "one closed oriented skin with a single cyclic link at every physical vertex",
      detail: `${components} components, Euler characteristic ${characteristic}, ${open} open edges, ${repeated} extra edge uses, ${same} equally directed pairs and ${links} broken links${links ? " beginning at " + witness : ""}.`,
    });
}
