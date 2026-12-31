import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSurfaceNet } from "../IHumanSurfaceNet";
import { addressHumanCutSites } from "./addressHumanCutSites";

/**
 * Keep the directed boundary of a witnessed cut patch on the final triangles.
 * The two faces must visit the edge oppositely. One lies on the cutter and
 * the other leaves it for a known wall. A missing witness is never a rim.
 *
 * @param source Signed exits (zero for unknown, -1 for stock, cutter owner
 *   plus one otherwise), or the ownership of a directly meshed composition.
 */
export function collectHumanCutEdges(
  tree: AutoMovieGeometryLoftAssembly.INode,
  parts: readonly string[],
  source: Int32Array | { readonly owners: Int32Array },
  indices: Uint32Array,
  addressed?: ReturnType<typeof addressHumanCutSites>,
  placements?: ReadonlyMap<number, string>,
): IHumanSurfaceNet.ICut[] {
  const { occurrences, stock, names } = addressed ?? addressHumanCutSites(tree);
  if (!occurrences.size) return [];
  // A signed projection already identifies the side. A mesh without
  // operand keys cannot disambiguate a name used with both signs.
  const polarity = parts.map((name, owner) => stock.has(name)
    ? !addressed && occurrences.has(name) ? 0 : -1
    : occurrences.has(name) ? owner + 1 : 0);
  const sides = source instanceof Int32Array ? source : source.owners.map((owner) => polarity[owner] ?? 0);
  const wall = (side: number): string | undefined => {
    const key = parts[side - 1]!;
    return names.get(key) ?? key;
  };
  const placement = (v: number): string => placements?.get(v) ?? parts[sides[v]! - 1]!;

  // Record both face uses in cutter order. A third use or two uses
  // with the same orientation invalidate the edge.
  const uses = new Map<number, { a: number; b: number; mask: number; site?: string }>();
  function record(a: number, b: number, c: number): void {
    const side = sides[a]!;
    if (side <= 0 || sides[b]! <= 0 || a === b || wall(side) !== wall(sides[b]!)) return;
    const key = Math.min(a, b) * sides.length + Math.max(a, b);
    const same = sides[c]! > 0 && wall(sides[c]!) === wall(side);
    const mask = sides[c] === 0 ? 4 : same ? 1 : 2;
    const start = same ? a : b;
    let use = uses.get(key);
    if (!use) {
      use = { a: start, b: same ? b : a, mask };
      uses.set(key, use);
    } else if (use.a !== start || (use.mask & mask)) use.mask = 4;
    else use.mask |= mask;
    if (same && placement(a) === placement(b) && placement(a) === placement(c))
      use.site = placement(a);
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]!, b = indices[i + 1]!, c = indices[i + 2]!;
    if (sides[a]! <= 0 && sides[b]! <= 0) continue;
    record(a, b, c);
    record(b, c, a);
    record(c, a, b);
  }
  const edges = new Map<string, { owner: number; occurrence: IHumanSurfaceNet.ICut["occurrence"]; rows: number[] }>();
  for (const { a, b, mask, site } of uses.values()) {
    if (mask !== 3) continue;
    const owner = sides[a]! - 1;
    const key = owner + "/" + (site ?? "");
    const group = edges.get(key);
    if (group) group.rows.push(a, b);
    else {
      const occurrence = site === undefined || stock.has(site) ? null : occurrences.get(site) ?? null;
      edges.set(key, { owner, occurrence, rows: [a, b] });
    }
  }
  return Array.from(edges.values(), ({ owner, occurrence, rows }) => ({
    owner, occurrence, edges: Int32Array.from(rows),
  }));
}
