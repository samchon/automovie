import { AutoMovieGeometrySubdivisionCage as Cage } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanSurface } from "../IHumanSurface";
import { buildSharedHumanSurface } from "./buildSharedHumanSurface";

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
  readonly fit: Omit<Cage.IMesh, "positions" | "indices" | "owners" | "charts" | "normals">;
} {
  const quads: Map<number, IQuad> = new Map();
  const meridians = new Map<string, AutoMovieVector3Tuple[][]>();
  const direct = buildSharedHumanSurface(sketches, true, quads, meridians);
  const n: number = direct.owners.length;
  const vertices: AutoMovieVector3Tuple[] = Array.from({ length: n }, (_, i) => [
    direct.positions[3 * i]!, direct.positions[3 * i + 1]!, direct.positions[3 * i + 2]!,
  ]);
  const faces: IQuad[] = [];
  const pinned: Set<number> = new Set();
  const creases: [number, number][] = [];
  for (const [name, ids] of Object.entries(direct.boundaries!)) {
    for (const v of ids) pinned.add(v);
    if (name.startsWith("lip.") || name.startsWith("slit.") || name.includes(".edge"))
      for (let i: number = 1; i < ids.length; ++i) creases.push([ids[i - 1]!, ids[i]!]);
  }
  const triangle: number[] = [];
  const boundary: Map<number, number> = new Map();
  const key = (a: number, b: number): number => Math.min(a, b) * n + Math.max(a, b);
  const edgeCount = (name: string, loop: Int32Array): number =>
    direct.openBoundaries?.has(name) ? loop.length - 1 : loop.length;
  for (const [name, loop] of Object.entries(direct.boundaries!))
    for (let i: number = 0, end = edgeCount(name, loop); i < end; ++i)
      boundary.set(key(loop[i]!, loop[(i + 1) % loop.length]!), -1);
  for (let t: number = 0; 3 * t < direct.indices.length; ++t) {
    const q: IQuad | undefined = quads.get(t);
    if (q !== undefined) {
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
    }
  }
  const mesh = Cage.evaluate({
    vertices, faces, parts: direct.parts, owners: Array.from(direct.owners),
    charts: vertices.map((_, v) => [direct.charts[2 * v]!, direct.charts[2 * v + 1]!]),
    levels: 1, projectToLimit: true, targets: vertices, pinned: Array.from(pinned),
    creases, tolerance: 0.00005,
  });
  // Every child quad starts at its parent's corner and continues to the
  // edge point. Consume this same physical point from the triangle side.
  for (let f: number = 0; f < faces.length; ++f) {
    const q = faces[f]!;
    for (let i: number = 0; i < 4; ++i) {
      const edge: number = key(q[i]!, q[(i + 1) % 4]!);
      if (boundary.has(edge)) boundary.set(edge, mesh.indices[24 * f + 6 * i + 1]!);
    }
  }
  const boundaries: Record<string, Int32Array> = {};
  for (const [name, loop] of Object.entries(direct.boundaries!)) {
    const ids: number[] = [];
    const end = edgeCount(name, loop);
    for (let i: number = 0; i < end; ++i) {
      const a: number = loop[i]!;
      const b: number = loop[(i + 1) % loop.length]!;
      const mid = boundary.get(key(a, b))!;
      ids.push(a);
      if (mid >= 0) ids.push(mid);
    }
    if (end < loop.length) ids.push(loop[end]!);
    boundaries[name] = Int32Array.from(ids);
  }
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
      positions, indices, owners, charts, parts: direct.parts, notes: direct.notes, boundaries,
      openBoundaries: direct.openBoundaries!,
    },
  };
}
