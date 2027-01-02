import { AutoMovieGeometrySubdivisionCage } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { buildHumanCageNet } from "./buildHumanCageNet";

type IQuad = readonly [number, number, number, number];
type ISurface = Omit<IHumanSurface, "normals">;

/**
 * Compare two constructions on the same physical supports. Fit the actual
 * unsplit skin quads, keeping intentional creases, opposing sheets and the
 * mixed triangle/quad boundary fixed. This candidate is never a fallback.
 */
export function fitHumanSurfaceCage(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
): {
  readonly direct: ISurface;
  readonly meridians: ReadonlyMap<string, AutoMovieVector3Tuple[][]>;
  readonly limit: ISurface;
  readonly fit: Omit<AutoMovieGeometrySubdivisionCage.IMesh, "positions" | "indices" | "owners" | "charts" | "normals">;
} {
  const quads: Map<number, IQuad> = new Map();
  const meridians = new Map<string, AutoMovieVector3Tuple[][]>();
  const direct = buildHumanCageNet(sketches, true, quads, meridians);
  const n: number = direct.owners.length;
  const vertices: AutoMovieVector3Tuple[] = Array.from({ length: n }, (_, i) => [
    direct.positions[3 * i]!, direct.positions[3 * i + 1]!, direct.positions[3 * i + 2]!,
  ]);
  const faces: IQuad[] = [];
  const pinned: Set<number> = new Set();
  const creases: [number, number][] = [];
  const openBoundaries: ReadonlySet<string> | undefined =
    direct.openBoundaries && new Set(direct.openBoundaries);
  const edgeCount = (name: string, loop: Int32Array): number =>
    openBoundaries?.has(name) ? loop.length - 1 : loop.length;
  const boundary: Map<number, number> = new Map();
  const key = (a: number, b: number): number => Math.min(a, b) * n + Math.max(a, b);
  for (const [name, ids] of Object.entries(direct.boundaries!)) {
    for (const v of ids) pinned.add(v);
    // Opposite margins use the same linear edge rule. Smoothing each
    // independently with its adjacent face points can close a thin gap.
    const crease = name.startsWith("lip.") || name.startsWith("slit.") ||
      name.includes(".edge") || direct.net?.rims[name] !== undefined;
    for (let i = 0, end = edgeCount(name, ids); i < end; ++i) {
      const a = ids[i]!, b = ids[(i + 1) % ids.length]!;
      boundary.set(key(a, b), -1);
      if (crease) creases.push([a, b]);
    }
  }
  const triangle: number[] = [];
  const cutEdges = new Set<number>();
  const unsplit = new Set<number>();
  for (const { edges } of direct.net?.cuts ?? [])
    for (let i = 0; i < edges.length; i += 2) {
      const edge = key(edges[i]!, edges[i + 1]!);
      cutEdges.add(edge);
      boundary.set(edge, -1);
    }
  for (const path of direct.net?.splits ?? [])
    for (let i = 1; i < path.length; ++i) boundary.set(key(path[i - 1]!, path[i]!), -1);
  for (let t: number = 0; 3 * t < direct.indices.length; ++t) {
    const q: IQuad | undefined = quads.get(t);
    // A quad subdivision erases its triangulation diagonal. When that
    // diagonal carries a cut, rim or earlier split, keep the two triangles
    // and refine their perimeter with the adjacent cells instead.
    const preserve = q && (boundary.has(key(q[0], q[2])) || boundary.has(key(q[1], q[3])));
    if (q && !preserve) {
      // The final volume test can reverse the complete winding. Read the
      // emitted edge order even if the original diagonal was b--d.
      const a: number = direct.indices[3 * t]!;
      const b: number = direct.indices[3 * t + 1]!;
      const c: number = direct.indices[3 * t + 2]!;
      const i: number = q.indexOf(a);
      const j: number = (q.indexOf(b) + 4 - i) % 4;
      const k: number = (q.indexOf(c) + 4 - i) % 4;
      faces.push(j < k ? q : [q[0], q[3], q[2], q[1]]);
      ++t;
      continue;
    }
    triangle.push(t);
    for (let i: number = 0; i < 3; ++i) {
      const a: number = direct.indices[3 * t + i]!;
      const b: number = direct.indices[3 * t + (i + 1) % 3]!;
      pinned.add(a);
      boundary.set(key(a, b), -1);
      if (cutEdges.has(key(a, b))) unsplit.add(key(a, b));
    }
  }
  const mesh = AutoMovieGeometrySubdivisionCage.evaluate({
    vertices, faces, parts: direct.parts, owners: Array.from(direct.owners),
    charts: vertices.map((_, v) => [direct.charts[2 * v]!, direct.charts[2 * v + 1]!]),
    levels: 1, projectToLimit: true, targets: vertices, pinned: Array.from(pinned),
    creases, tolerance: 0.00005,
  });
  // Every child quad starts at its parent's corner and continues to the
  // edge point. Consume this same physical point from the triangle side.
  const splits: Int32Array[] = [...(direct.net?.splits ?? [])];
  const recorded = new Uint8Array(mesh.positions.length / 3);
  for (let f: number = 0; f < faces.length; ++f) {
    const q = faces[f]!;
    for (let i: number = 0; i < 4; ++i) {
      const a = q[i]!, b = q[(i + 1) % 4]!;
      const edge: number = key(a, b);
      const mid = mesh.indices[24 * f + 6 * i + 1]!;
      if (!recorded[mid]) {
        recorded[mid] = 1;
        splits.push(Int32Array.of(a, mid, b));
      }
      if (boundary.has(edge)) boundary.set(edge, mid);
    }
  }
  const boundaries: Record<string, Int32Array> = {};
  const inherit = (a: number, b: number, mid: number): void => {
    if (mid < 0 || recorded[mid] === 2) return;
    recorded[mid] = 2;
    // Two chart endpoints around a periodic cut meet at the wrap,
    // not halfway around the opposite side of the drawing.
    const owner: number = direct.owners[a]!;
    if (owner !== direct.owners[b]) return;
    mesh.owners[mid] = owner;
    const part: string = direct.parts[owner]!;
    const between = (k: number, period: number): void => {
      const x: number = direct.charts[2 * a + k]!;
      const delta: number = direct.charts[2 * b + k]! - x;
      const t: number = x + (delta - period * Math.round(delta / period)) / 2;
      mesh.charts[2 * mid + k] = t - period * Math.floor(t / period);
    };
    between(1, 1);
    if (part === "lids" || part === "lids.right") between(0, HUMAN_LID_RING.stations);
  };
  // Traverse the two sides in anatomical order, even when the polygon
  // visits one in reverse. A triangle on only one side leaves its
  // partner at the halfway parameter of the unsplit edge. Keep that
  // parent interval intact instead of advancing the other row by one.
  const rims: Record<string, readonly [Int32Array, Int32Array]> = {};
  for (const [name, [a, b]] of Object.entries(direct.net?.rims ?? {})) {
    const upper: number[] = [a[0]!], lower: number[] = [b[0]!];
    for (let k = 1; k < a.length; ++k) {
      const u: number = boundary.get(key(a[k - 1]!, a[k]!))!;
      const v: number = boundary.get(key(b[k - 1]!, b[k]!))!;
      inherit(a[k - 1]!, a[k]!, u);
      inherit(b[k - 1]!, b[k]!, v);
      if (u >= 0 && v >= 0) {
        upper.push(u);
        lower.push(v);
      }
      upper.push(a[k]!);
      lower.push(b[k]!);
    }
    rims[name] = [Int32Array.from(upper), Int32Array.from(lower)];
  }
  for (const path of direct.net?.splits ?? [])
    for (let i = 1; i < path.length; ++i) {
      const a: number = path[i - 1]!, b: number = path[i]!;
      inherit(a, b, boundary.get(key(a, b))!);
    }
  for (const [name, loop] of Object.entries(direct.boundaries!)) {
    const ids: number[] = [];
    const end = edgeCount(name, loop);
    for (let i: number = 0; i < end; ++i) {
      const a: number = loop[i]!;
      const b: number = loop[(i + 1) % loop.length]!;
      const mid = boundary.get(key(a, b))!;
      ids.push(a);
      if (mid >= 0) {
        inherit(a, b, mid);
        ids.push(mid);
      }
    }
    if (end < loop.length) ids.push(loop[end]!);
    boundaries[name] = Int32Array.from(ids);
  }
  // A retained triangle edge is its own successor. Only a witnessed
  // child point can divide that interval.
  const notes = [...direct.notes];
  const cuts = direct.net?.cuts?.flatMap((cut) => {
    const rows: number[] = [];
    for (let i = 0; i < cut.edges.length; i += 2) {
      const a = cut.edges[i]!, b = cut.edges[i + 1]!;
      const edge = key(a, b);
      const mid = boundary.get(edge)!;
      if (mid >= 0) rows.push(a, mid, mid, b);
      else if (unsplit.has(edge)) rows.push(a, b);
      else notes.push({
        node: direct.parts[cut.owner]!,
        contract: "a directed cut edge has a physical successor",
        detail: `The replacement lost edge ${a} to ${b}. No child interval was assigned.`,
      });
    }
    return rows.length ? [{ ...cut, edges: Int32Array.from(rows) }] : [];
  });
  const closure: number[] = [];
  const split = (a: number, b: number, c: number): void => {
    const ab: number = a < n && b < n ? boundary.get(key(a, b)) ?? -1 : -1;
    const bc: number = b < n && c < n ? boundary.get(key(b, c)) ?? -1 : -1;
    const ca: number = c < n && a < n ? boundary.get(key(c, a)) ?? -1 : -1;
    if (ab >= 0) {
      split(a, ab, c);
      split(ab, b, c);
    } else if (bc >= 0) split(b, c, a);
    else if (ca >= 0) split(c, a, b);
    else closure.push(a, b, c);
  };
  for (const t of triangle) split(direct.indices[3 * t]!, direct.indices[3 * t + 1]!, direct.indices[3 * t + 2]!);
  const { positions, owners, charts, indices: cells, normals: _normals, ...fit } = mesh;
  const indices: Uint32Array = new Uint32Array(cells.length + closure.length);
  indices.set(cells);
  indices.set(closure, cells.length);
  return {
    direct, fit, meridians,
    limit: {
      positions, indices, owners, charts, parts: direct.parts, notes, boundaries,
      openBoundaries: direct.openBoundaries!,
      ...(direct.net && { net: { rims, splits, ...(cuts && { cuts }) } }),
    },
  };
}
