import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";

import type { IHumanJoinStrip } from "./IHumanJoinStrip";
import { planHumanJoinDisks } from "./planHumanJoinDisks";
import { planHumanStripConstraints } from "./planHumanStripConstraints";
import type { prepareHumanContourClearance } from "./prepareHumanContourClearance";
import { triangulateHumanStrip } from "./triangulateHumanStrip";

interface IReplacement {
  readonly indices: number[];
  readonly edges: number[];
  readonly opposite?: number;
  readonly strip: boolean;
  readonly faces?: readonly number[];
}

/**
 * Triangulate the projected anatomical cells in guide order. The guide
 * split supplies incidence and a deterministic tie, never a reason to
 * retain a reversed face when the other diagonal is admissible.
 *
 * A flip replaces the interior of one disk. Its entire directed perimeter
 * stays fixed. Reserve each new edge before the next cell can request it
 * and admit a reflected edit only with its reflected disk.
 */
export function stitchHumanContour(
  guide: Uint32Array,
  cells: Map<number, readonly [number, number, number, number]>,
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  nx: Float64Array,
  ny: Float64Array,
  nz: Float64Array,
  orientation: number,
  joined: Uint8Array,
  fixed: Uint8Array,
  partners?: Int32Array,
  strips: ReadonlyMap<number, IHumanJoinStrip> = new Map(),
  landed?: Uint8Array,
  rails?: ReadonlyMap<number, string>,
  admit?: (a: number, b: number) => boolean,
  prepared?: ReturnType<typeof prepareHumanContourClearance>,
): Uint32Array {
  type Cell = readonly [number, number, number, number];
  const count: number = nx.length;
  const key = (a: number, b: number): number => Math.min(a, b) * count + Math.max(a, b);
  const outward = (a: number, b: number, c: number): boolean => {
    if (prepared?.obstructed?.(a, b, c)) return false;
    const x: number = px[b]! - px[a]!;
    const y: number = py[b]! - py[a]!;
    const z: number = pz[b]! - pz[a]!;
    const u: number = px[c]! - px[a]!;
    const v: number = py[c]! - py[a]!;
    const w: number = pz[c]! - pz[a]!;
    const ax: number = y * w - z * v;
    const ay: number = z * u - x * w;
    const az: number = x * v - y * u;
    return orientation * (ax * (nx[a]! + nx[b]! + nx[c]!)
      + ay * (ny[a]! + ny[b]! + ny[c]!) + az * (nz[a]! + nz[b]! + nz[c]!)) > 0;
  };
  const turned: Set<number> = new Set();
  const candidates: Map<number, IReplacement> = new Map();
  const diagonals: Map<number, number> = new Map();
  const eligible = (v: number): boolean => !fixed[v] && (!landed || landed[v] === 1);
  const stripFaces: Set<number> = new Set();
  let occupied: Set<number> | undefined;
  const originalEdges = (): Set<number> => {
    if (occupied) return occupied;
    occupied = new Set();
    for (let i: number = 0; i < guide.length; ++i)
      occupied.add(key(guide[i]!, guide[i % 3 === 2 ? i - 2 : i + 1]!));
    return occupied;
  };
  const edges = (indices: ArrayLike<number>): Set<number> => {
    const found: Set<number> = new Set();
    for (let i: number = 0; i < indices.length; ++i)
      found.add(key(indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!));
    return found;
  };
  const witnesses: Map<number, boolean> = new Map();
  const admitted = (edge: number): boolean => {
    if (!admit) return true;
    const previous: boolean | undefined = witnesses.get(edge);
    if (previous !== undefined) return previous;
    const accepted: boolean = admit(Math.floor(edge / count), edge % count);
    witnesses.set(edge, accepted);
    return accepted;
  };
  const squared = (a: number, b: number): number => {
    const x: number = px[b]! - px[a]!, y: number = py[b]! - py[a]!, z: number = pz[b]! - pz[a]!;
    return x * x + y * y + z * z;
  };
  // Changes of resolution are one annulus, not independent diagonal
  // decisions. Reserve the two physical rails and the phase meridian.
  for (const [face, strip] of strips) {
    const { first, second, mirror } = strip;
    const size: number = first.length + second.length;
    for (let i: number = face; i < face + size; ++i) stripFaces.add(i);
    if (partners && mirror !== undefined && mirror < face) continue;
    if (!first.some((v) => joined[v]) && !second.some((v) => joined[v])) continue;
    const original: Uint32Array = guide.subarray(3 * face, 3 * (face + size));
    const opposite = partners && mirror !== undefined ? guide.subarray(3 * mirror, 3 * (mirror + size)) : undefined;
    const oriented = (tiles: ArrayLike<number>): boolean => {
      for (let i: number = 0; i < tiles.length; i += 3)
        if (!outward(tiles[i]!, tiles[i + 1]!, tiles[i + 2]!)) return false;
      return true;
    };
    if (oriented(original) && (!opposite || oriented(opposite))) continue;
    const self: Int32Array | undefined = mirror === undefined ? partners : undefined;
    const free = (v: number): boolean => eligible(v) && (!partners || eligible(partners[v]!));
    const protectedEdge = (a: number, b: number): boolean =>
      rails?.has(key(a, b)) === true || (partners !== undefined && rails?.has(key(partners[a]!, partners[b]!)) === true);
    const constraints = planHumanStripConstraints(strip, original, free, protectedEdge, key, self);
    if (!constraints) continue;
    const taken: Set<number> = originalEdges();
    const local: Set<number> = edges(original);
    const other: Set<number> = opposite ? edges(opposite) : local;
    const forbidden: Set<number> = new Set();
    const allowed = (a: number, b: number): boolean => {
      const edge = key(a, b);
      if (forbidden.has(edge) || (!local.has(edge) && (taken.has(edge) || !free(a) || !free(b)))) return false;
      if (!partners) return true;
      const twin = key(partners[a]!, partners[b]!);
      return !forbidden.has(twin) && (other.has(twin) || (!taken.has(twin) && free(a) && free(b)));
    };
    const facing = (a: number, b: number, c: number): boolean =>
      outward(a, b, c) && (!partners || outward(partners[a]!, partners[c]!, partners[b]!));
    // A shortest path can still bridge the opposite wall of a slot.
    // Constrain the next solve by every failed chord of the whole path.
    // Every retry removes at least one edge from the finite grid.
    let indices: number[] | undefined;
    let added: number[] = [];
    for (;;) {
      indices = triangulateHumanStrip(strip, facing, allowed, squared, constraints.allows);
      if (!indices) break;
      constraints.complete?.(indices);
      const proposed: Set<number> = edges(indices);
      if (proposed.size !== 2 * size) {
        indices = undefined;
        break;
      }
      added = Array.from(proposed).filter((edge) => !local.has(edge));
      const before: number = forbidden.size;
      for (const edge of added) if (!admitted(edge)) forbidden.add(edge);
      if (opposite && partners)
        for (const edge of proposed) {
          const twin = key(partners[Math.floor(edge / count)]!, partners[edge % count]!);
          if (!other.has(twin) && !admitted(twin)) forbidden.add(twin);
        }
      if (before === forbidden.size) break;
    }
    if (!indices) continue;
    const proposed = edges(indices);
    if (rails && Array.from(local).some((edge) => rails.has(edge) && !proposed.has(edge))) continue;
    if (partners && mirror !== undefined) {
      const reflected: number[] = [];
      for (let i: number = 0; i < indices.length; i += 3)
        reflected.push(partners[indices[i]!]!, partners[indices[i + 2]!]!, partners[indices[i + 1]!]!);
      if (reflected.some((v) => v < 0)) continue;
      const mirrored = edges(reflected);
      if (rails && Array.from(other).some((edge) => rails.has(edge) && !mirrored.has(edge))) continue;
      const additions = Array.from(mirrored).filter((edge) => !other.has(edge));
      candidates.set(mirror, { indices: reflected, edges: additions, opposite: face, strip: true });
    }
    candidates.set(face, {
      indices, edges: added, ...(partners && mirror !== undefined && { opposite: mirror }), strip: true,
    });
  }
  const flips: Map<number, Cell> = new Map();
  for (let face: number = 0; face < guide.length / 3; ++face) {
    if (stripFaces.has(face)) continue;
    const i: number = 3 * face;
    const q: Cell | undefined = cells.get(face);
    if (!q) {
      const a: number = guide[i]!, b: number = guide[i + 1]!, c: number = guide[i + 2]!;
      if ((joined[a] || joined[b] || joined[c]) && eligible(a) && eligible(b) && eligible(c) &&
          !outward(a, b, c)) turned.add(face);
      continue;
    }
    const start: number = face++;
    const [a, b, c, d] = q;
    if (!q.every(eligible) || !(joined[a] || joined[b] || joined[c] || joined[d])) continue;
    const inFirst = (v: number): boolean => v === guide[i] || v === guide[i + 1] || v === guide[i + 2];
    const ac: boolean = inFirst(a) && inFirst(c);
    const [p, r, s, t]: Cell = ac ? q : [b, c, d, a];
    if (rails?.has(key(p, s))) continue;
    if (outward(p, r, s) && outward(p, s, t)) continue;
    turned.add(start);
    if (outward(r, s, t) && outward(r, t, p)) {
      flips.set(start, [r, s, t, p]);
      if (partners) diagonals.set(key(p, s), start);
    }
  }
  for (const [face, [a, b, c, d]] of flips) {
    const edge: number = key(a, c);
    if (originalEdges().has(edge) || !admitted(edge)) continue;
    const opposite = partners && diagonals.get(key(partners[b]!, partners[d]!));
    if (partners) {
      const twin = opposite !== undefined ? flips.get(opposite) : undefined;
      if (!twin || key(twin[0], twin[2]) !== key(partners[a]!, partners[c]!)) continue;
    }
    candidates.set(face, {
      indices: [a, b, c, a, c, d], edges: [edge], ...(opposite !== undefined && { opposite }), strip: false,
    });
  }
  // A reflected edit is a single decision. An absent twin must release
  // both halves before the disk planner reserves any incident faces.
  const releaseUnpaired = (): void => {
    if (!partners) return;
    for (const [face, edit] of candidates)
      if (edit.opposite !== undefined && !candidates.has(edit.opposite)) candidates.delete(face);
  };
  const planDisks = (targets: ReadonlySet<number>, permitted: (edge: number) => boolean): void => {
    if (!targets.size) return;
    for (const disk of planHumanJoinDisks(
      guide, cells, stripFaces, targets, candidates, joined, eligible, outward, originalEdges, permitted, squared,
      rails, partners,
    )) candidates.set(disk.faces[0]!, { ...disk, strip: false });
  };
  releaseUnpaired();
  for (const face of candidates.keys()) turned.delete(face);
  planDisks(turned, admitted);
  if (!candidates.size) return guide;
  let result: Uint32Array | undefined;
  const clear = (retained?: ReadonlySet<number>): void => {
    // Keep old and proposed disks in one query. Ignore comparisons only
    // against the faces the same replacement will remove. Other disks may
    // be refused, so any surviving subset has to clear both versions.
    const firstProposal: number = guide.length / 3;
    const proposal: number[] = [];
    const indices: number[] = Array.from(guide);
    const positions: number[] = prepared?.positions ?? new Array<number>(3 * count);
    if (!prepared) for (let v: number = 0; v < count; ++v) {
      positions[3 * v] = pz[v]! * 0.001;
      positions[3 * v + 1] = py[v]! * 0.001;
      positions[3 * v + 2] = -px[v]! * 0.001;
    }
    for (const [face, edit] of candidates) {
      for (let i: number = 0; i < edit.indices.length; i += 3) {
        proposal.push(face);
        indices.push(edit.indices[i]!, edit.indices[i + 1]!, edit.indices[i + 2]!);
      }
    }
    const clearance = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions, indices, normals: null, uvs: null, skin: null,
      physicalVertices: {
        sources: [{ domain: "construction", id: 0, count }],
        vertices: Array.from({ length: count }, (_, i) => i),
      },
    });
    const refuse = (face: number, other: number): void => {
      const first = proposal[face - firstProposal];
      if (first === undefined || retained?.has(first)) return;
      const edit = candidates.get(first);
      if (!edit || (edit.faces ? edit.faces.includes(other)
        : other >= first && other < first + edit.indices.length / 3)) return;
      candidates.delete(first);
    };
    for (const { triangle, other } of clearance(positions).crossings) {
      refuse(triangle, other);
      refuse(other, triangle);
    }
    releaseUnpaired();
  };
  clear();
  // A flip can pass the local profile and orientation constraints yet
  // intersect another sheet. Give its original cell the same one-ring
  // search as a cell with no oriented diagonal. Keep accepted edits
  // reserved, and exclude the failed diagonal from every alternative.
  const blocked: Set<number> = new Set();
  const remaining: Set<number> = new Set();
  for (const [face, [a, , c]] of flips) {
    if (turned.has(face) || candidates.has(face)) continue;
    remaining.add(face);
    blocked.add(key(a, c));
  }
  if (remaining.size) {
    const retained: Set<number> = new Set(candidates.keys());
    planDisks(remaining, (edge) => !blocked.has(edge) && admitted(edge));
    if (candidates.size > retained.size) clear(retained);
  }
  if (!candidates.size) return guide;
  const taken = originalEdges();
  const apply = (face: number, edit: IReplacement): void => {
    result ??= guide.slice();
    if (edit.faces) {
      for (let i = 0; i < edit.faces.length; ++i) {
        const target = edit.faces[i]!;
        cells.delete(target);
        result.set(edit.indices.slice(3 * i, 3 * i + 3), 3 * target);
      }
    } else result.set(edit.indices, 3 * face);
    for (const edge of edit.edges) taken.add(edge);
    if (edit.strip)
      for (let i: number = face; i < face + edit.indices.length / 3; ++i) cells.delete(i);
  };
  for (const [face, edit] of candidates) {
    if (edit.edges.some((edge) => taken.has(edge))) continue;
    if (edit.opposite !== undefined && edit.opposite !== face) {
      const twin = candidates.get(edit.opposite);
      if (!twin || twin.edges.some((edge) => taken.has(edge) || edit.edges.includes(edge))) continue;
      apply(edit.opposite, twin);
      candidates.delete(edit.opposite);
    }
    apply(face, edit);
  }
  return result ?? guide;
}
