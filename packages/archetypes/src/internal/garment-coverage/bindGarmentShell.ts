import type { IUnderwearShell } from "../underwear/IUnderwearShell";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";

/**
 * Read one shell's edge anchors against the wearer's triangles.
 *
 * An anchor names a skin vertex, or the point at a fraction along a skin edge,
 * so it holds in every pose of the same topology. Anchors compare by physical
 * point, so either copy of a declared seam vertex names the same place. A
 * shell triangle is held when its three anchor points lie on the closure of
 * one distinct skin triangle. Their weights on that triangle's second and
 * third corners give the shell triangle's oriented share of the skin
 * triangle's area exactly. A share below -1e-12 is reversed. A share within
 * 1e-12 of zero is degenerate: it keeps its edges, so its neighbours stay
 * joined, but reaches no skin point.
 *
 * A directed edge of a held triangle without its reversed twin bounds the
 * held shell. Joins use shell vertex identity, as the layer is drawn. A panel
 * that bridges skin, such as a gusset spanning the legs, straddles skin
 * triangles and cannot be held.
 */
export function bindGarmentShell(
  shell: IUnderwearShell,
  topology: IGarmentWearerTopology,
): IGarmentShellBinding {
  const { sources, partners, blends, indices, positions }: IUnderwearShell = shell;
  const { vertices, points, physical, faces, start, fans }: IGarmentWearerTopology = topology;
  const count: number = sources.length;
  if (
    partners.length !== count ||
    blends.length !== count ||
    positions.length !== 3 * count ||
    indices.length % 3 !== 0 ||
    !indices.every((index: number): boolean =>
      Number.isSafeInteger(index) && index >= 0 && index < count)
  )
    return {
      malformed: true,
      count: 0,
      sources: new Int32Array(0),
      partners: new Int32Array(0),
      blends: new Float64Array(0),
      triangles: new Int32Array(0),
      anchored: new Uint8Array(0),
      unbound: [],
      straddling: [],
      reversed: [],
      holders: new Int32Array(0),
      shares: new Float64Array(0),
      boundary: [],
      borders: [],
      reached: new Uint8Array(points),
    };

  function holds(triangle: number, point: number): boolean {
    const c: number = 3 * triangle;
    return faces[c] === point ||
      faces[c +
      1] === point ||
      faces[c +
      2] === point;
  }
  /** Distinct skin triangles holding both points. */
  function adjacent(first: number, second: number): number {
    let found: number = 0;
    for (let row: number = start[first]!; row < start[first + 1]!; ++row)
      if (holds(fans[row]!, second)) ++found;
    return found;
  }
  function vertex(value: number): boolean {
    return Number.isSafeInteger(value) && value >= 0 && value < vertices;
  }

  const from: Int32Array = new Int32Array(count).fill(-1);
  const to: Int32Array = new Int32Array(count).fill(-1);
  const weight: Float64Array = Float64Array.from(blends);
  const anchored: Uint8Array = new Uint8Array(count);
  const unbound: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    const s: number = sources[k]!;
    const t: number = partners[k]!;
    const b: number = blends[k]!;
    if (vertex(s) && vertex(t) && b >= 0 && b <= 1) {
      const ps: number = physical[s]!;
      const pt: number = physical[t]!;
      if (ps === pt ? start[ps + 1]! > start[ps]! : adjacent(ps, pt) > 0) {
        from[k] = s;
        to[k] = t;
        anchored[k] = 1;
        continue;
      }
    }
    unbound.push(k);
  }
  /** Skin point an anchor coincides with, or -1 inside an edge. */
  function point(k: number): number {
    const b: number = weight[k]!;
    const ps: number = physical[from[k]!]!;
    const pt: number = physical[to[k]!]!;
    return ps === pt || b === 0 ? ps : b === 1 ? pt : -1;
  }
  function on(triangle: number, k: number): boolean {
    const at: number = point(k);
    return at >= 0
      ? holds(triangle, at)
      : holds(triangle, physical[from[k]!]!) && holds(triangle, physical[to[k]!]!);
  }
  function share(k: number, corner: number): number {
    return (physical[from[k]!] === corner ? 1 - weight[k]! : 0) +
      (physical[to[k]!] === corner ? weight[k]! : 0);
  }

  const triangles: Int32Array = Int32Array.from(indices);
  const size: number = triangles.length / 3;
  const holders: Int32Array = new Int32Array(size).fill(-1);
  const shares: Float64Array = new Float64Array(size);
  const straddling: number[] = [];
  const reversed: number[] = [];
  for (let f: number = 0; f < size; ++f) {
    const a: number = triangles[3 * f]!;
    const b: number = triangles[3 * f + 1]!;
    const c: number = triangles[3 * f + 2]!;
    if (!anchored[a] || !anchored[b] || !anchored[c]) continue;
    // Any holder surrounds both points of an edge anchor, or two distinct
    // vertex anchors, so one fan lists every candidate.
    let seed: number = -1;
    let mate: number = -1;
    for (let j: number = 0; j < 3 && seed < 0; ++j) {
      const k: number = triangles[3 * f + j]!;
      if (point(k) < 0) {
        seed = physical[from[k]!]!;
        mate = physical[to[k]!]!;
      }
    }
    if (seed < 0) {
      seed = point(a);
      mate = point(b) !== seed ? point(b) : point(c);
    }
    let holder: number = -1;
    let area: number = 0;
    for (let row: number = start[seed]!; row < start[seed + 1]!; ++row) {
      const t: number = fans[row]!;
      if (!holds(t, mate) || !on(t, a) || !on(t, b) || !on(t, c)) continue;
      const u: number = faces[3 * t + 1]!;
      const v: number = faces[3 * t + 2]!;
      const au: number = share(a, u);
      const av: number = share(a, v);
      area = (share(b, u) - au) * (share(c, v) - av) -
        (share(b, v) - av) * (share(c, u) - au);
      holder = t;
      break;
    }
    if (holder < 0) straddling.push(f);
    else if (area < -1e-12) reversed.push(f);
    else {
      holders[f] = holder;
      shares[f] = area;
    }
  }

  const edges: Set<number> = new Set();
  const reached: Uint8Array = new Uint8Array(points);
  for (let f: number = 0; f < size; ++f) {
    if (holders[f]! < 0) continue;
    for (let j: number = 0; j < 3; ++j) {
      const k: number = triangles[3 * f + j]!;
      edges.add(k * count + triangles[3 * f + (j + 1) % 3]!);
      const at: number = point(k);
      if (shares[f]! > 1e-12 && at >= 0) reached[at] = 1;
    }
  }
  /** Whether a shell edge lies along a skin edge that only one triangle uses. */
  function open(p: number, q: number): boolean {
    const ends: number[] = [];
    for (const k of [p, q]) {
      const at: number = point(k);
      for (
        const end of
        at >= 0 ? [at] : [physical[from[k]!]!, physical[to[k]!]!]
      )
        if (!ends.includes(end)) ends.push(end);
    }
    return ends.length === 2 && adjacent(ends[0]!, ends[1]!) === 1;
  }
  const boundary: number[] = [];
  const borders: boolean[] = [];
  for (const key of edges) {
    const p: number = Math.floor(key / count);
    const q: number = key - p * count;
    if (edges.has(q * count + p)) continue;
    boundary.push(p, q);
    borders.push(open(p, q));
  }
  return {
    malformed: false,
    count,
    sources: from,
    partners: to,
    blends: weight,
    triangles,
    anchored,
    unbound,
    straddling,
    reversed,
    holders,
    shares,
    boundary,
    borders,
    reached,
  };
}
