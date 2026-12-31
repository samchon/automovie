import type { IAutoMovieMesh, IAutoMoviePartCage } from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";
import { orient3d } from "../binary64/orient3d";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

type Point = readonly [number, number, number];
type Path = readonly (string | number)[];
type Polygon = { face: string; corner: number | null; v: number[] };
type Edge = { a: number; b: number; sides: Polygon[]; sharp: boolean };
type Fan = { faces: Polygon[]; neighbors: number[]; crease: number[] };
type Level = {
  points: Map<number, Point>;
  fans: Map<number, Fan>;
  edges: Map<string, Edge>;
  centers: Map<Polygon, Point>;
};
type Leaf = { polygon: Polygon; points: Point[]; sharp: boolean[] };

function pair(a: number, b: number): string {
  return a < b ? a + ":" + b : b + ":" + a;
}

function at(v: number[], i: number): number {
  return v[(i + v.length) % v.length]!;
}

function mean(points: Point[]): Point {
  let x = 0, y = 0, z = 0;
  for (const p of points) {
    x += p[0];
    y += p[1];
    z += p[2];
  }
  return [x / points.length, y / points.length, z / points.length];
}

function ring(points: Map<number, Point>, faces: Polygon[], sharp: Set<string>): Level {
  const fans = new Map<number, Fan>();
  const edges = new Map<string, Edge>();
  const centers = new Map<Polygon, Point>();
  for (const face of faces) {
    centers.set(face, mean(face.v.map((id) => points.get(id)!)));
    for (const [i, a] of face.v.entries()) {
      let fan = fans.get(a);
      if (!fan) fans.set(a, fan = { faces: [], neighbors: [], crease: [] });
      fan.faces.push(face);
      const b = at(face.v, i + 1);
      const key = pair(a, b);
      const edge = edges.get(key);
      if (edge) edge.sides.push(face);
      else edges.set(key, { a, b, sides: [face], sharp: sharp.has(key) });
    }
  }
  for (const edge of edges.values()) {
    const { a, b, sides } = edge;
    if (sides.length === 1) edge.sharp = true;
    fans.get(a)!.neighbors.push(b);
    fans.get(b)!.neighbors.push(a);
    if (edge.sharp) {
      fans.get(a)!.crease.push(b);
      fans.get(b)!.crease.push(a);
    }
  }
  return { points, fans, edges, centers };
}

function validate(level: Level, names: string[], sharp: Map<string, string>, issues: ModelIssues, path: Path): boolean {
  const start = issues.errors.length;
  const fail = (group: string, key: string, reason: string): void =>
    issues.tell("model.assembly", "conflict", [...path, group, key], reason, key);
  for (const [key, name] of sharp)
    if (!level.edges.has(key)) fail("sharp", name, "A sharp pair must name an edge of a face.");
  for (const { a, b, sides } of level.edges.values()) {
    const label = `Edge ${names[a]} to ${names[b]}`;
    if (sides.length > 2)
      fail("faces", sides[2]!.face, `${label} has ${sides.length} incident faces.`);
    else if (sides.length === 2) {
      const other = sides[1]!;
      if (at(other.v, other.v.indexOf(a) + 1) === b)
        fail("faces", other.face, `${label} has reversed winding against ${sides[0]!.face}.`);
    }
  }
  if (issues.errors.length > start) return false;
  for (const [id, name] of names.entries()) {
    const fan = level.fans.get(id);
    if (!fan) {
      fail("vertices", name, "A vertex must belong to a face.");
      continue;
    }
    const seen = new Set([fan.faces[0]!]);
    for (const { v } of seen) {
      const i = v.indexOf(id);
      for (const j of [i - 1, i + 1])
        for (const side of level.edges.get(pair(id, at(v, j)))!.sides) seen.add(side);
    }
    if (seen.size !== fan.faces.length)
      fail("vertices", name, "Faces around this vertex form disconnected fans.");
  }
  const seen = new Set([level.centers.keys().next().value!]);
  for (const { v } of seen)
    for (const [i, a] of v.entries())
      for (const side of level.edges.get(pair(a, at(v, i + 1)))!.sides) seen.add(side);
  for (const face of level.centers.keys())
    if (!seen.has(face)) {
      fail("faces", face.face, "A cage must be connected across edges.");
      break;
    }
  return start === issues.errors.length;
}

/** Catmull-Clark vertex masks. The limit mask applies after the incident polygons are quads. */
function move(level: Level, id: number, limit: boolean): Point {
  const p = level.points.get(id)!;
  const { neighbors, crease, faces } = level.fans.get(id)!;
  if (crease.length >= 3) return p;
  if (crease.length === 2) {
    const a = level.points.get(crease[0]!)!;
    const b = level.points.get(crease[1]!)!;
    const d = limit ? 6 : 8;
    const axis = (i: number): number => p[i]! + ((a[i]! - p[i]!) + (b[i]! - p[i]!)) / d;
    return [axis(0), axis(1), axis(2)];
  }
  const n = neighbors.length;
  const near = mean(neighbors.map((j) => level.points.get(j)!));
  const other = mean(faces.map((face) => limit
    ? level.points.get(at(face.v, face.v.indexOf(id) + 2))!
    : level.centers.get(face)!));
  const axis = (i: number): number => p[i]! +
    ((limit ? 4 : 1) * (near[i]! - p[i]!) + (other[i]! - p[i]!)) / (limit ? n + 5 : n);
  return [axis(0), axis(1), axis(2)];
}

function distance(a: Point, b: Point): number {
  const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2];
  return Math.sqrt(x * x + y * y + z * z);
}

function difference(a: Point, b: Point, c: Point, d: Point): number {
  const axis = (i: number): number => (a[i]! - b[i]!) - (c[i]! - d[i]!);
  return distance([axis(0), axis(1), axis(2)], [0, 0, 0]);
}

/**
 * A regular bicubic span has second derivatives bounded by the largest
 * control second differences in each direction. Linear interpolation costs
 * at most 1/8 of that bound per direction. Charge it twice for hanging
 * edge samples, plus the bilinear twist times the maximum covariance 1/4.
 * Around an extraordinary point every descendant stays in the support hull.
 */
function errorBound(level: Level, face: Polygon, limit: Point[]): number {
  const { v } = face;
  const grid: Point[] = [];
  const inside = [5, 6, 10, 9];
  let regular = true;
  let fixed = true;
  for (const [i, id] of v.entries()) {
    grid[inside[i]!] = level.points.get(id)!;
    const fan = level.fans.get(id)!;
    fixed &&= fan.crease.length >= 3 && level.edges.get(pair(id, at(v, i + 1)))!.sharp;
    regular &&= fan.crease.length === 0 && fan.faces.length === 4 &&
      fan.faces.every((side) => side.v.length === 4);
  }
  const twist = difference(limit[0]!, limit[1]!, limit[3]!, limit[2]!) / 4;
  if (fixed && twist === 0) return 0;
  if (regular) {
    for (const [i, a] of v.entries()) {
      const b = at(v, i + 1);
      const before = at(v, i - 1);
      const side = level.edges.get(pair(a, b))!.sides.find((f) => f !== face)!;
      const diagonal = level.fans.get(a)!.faces.find((f) =>
        !f.v.includes(before) && !f.v.includes(b));
      if (!diagonal) {
        regular = false;
        break;
      }
      const start = inside[i]!;
      const step = inside[(i + 1) % 4]! - start;
      const outer = start + start - inside[(i + 3) % 4]!;
      const j = side.v.indexOf(a);
      grid[outer] = level.points.get(at(side.v, j + 1))!;
      grid[outer + step] = level.points.get(at(side.v, j + 2))!;
      grid[outer - step] = level.points.get(at(diagonal.v, diagonal.v.indexOf(a) + 2))!;
    }
    if (regular) {
      let u = 0, w = 0;
      for (let i = 0; i < 8; ++i) {
        const k = 4 * (i >> 1) + (i & 1);
        u = Math.max(u, difference(grid[k]!, grid[k + 1]!, grid[k + 1]!, grid[k + 2]!));
        w = Math.max(w, difference(grid[i]!, grid[i + 4]!, grid[i + 4]!, grid[i + 8]!));
      }
      return (u + w) / 4 + twist;
    }
  }
  let radius = 0;
  for (const id of v)
    for (const side of level.fans.get(id)!.faces)
      for (const j of side.v)
        radius = Math.max(radius, distance(grid[5]!, level.points.get(j)!));
  return 2 * radius;
}

/**
 * Every boundary segment of a fully creased face with fixed corners stays
 * straight. For a convex planar face the interior masks remain in that same
 * polygon, so its first corner charts already cover the limit surface.
 */
function fixedPanel(level: Level, v: number[]): boolean {
  for (const [i, id] of v.entries())
    if (level.fans.get(id)!.crease.length < 3 || !level.edges.get(pair(id, at(v, i + 1)))!.sharp)
      return false;
  const points = v.map((id) => level.points.get(id)!);
  const a = points[0]!, b = points[1]!, c = points[2]!;
  for (let i = 3; i < points.length; ++i)
    if (orient3d(...a, ...b, ...c, ...points[i]!) !== 0) return false;
  for (const [x, y] of [[0, 1], [1, 2], [2, 0]] as const) {
    const turn = (p: Point, q: Point, r: Point): number =>
      Math.sign(orient2d(p[x], p[y], q[x], q[y], r[x], r[y]));
    const side = turn(a, b, c);
    if (!side) continue;
    // Both the edge turns and the fan from a must agree. Keep that fan
    // in the half-plane of the first edge to exclude multiple windings.
    for (let i = 2; i < points.length; ++i) {
      const p = points[i - 1]!, q = points[i]!, r = points[(i + 1) % points.length]!;
      if (turn(a, b, q) !== side || turn(a, p, q) !== side || turn(p, q, r) !== side)
        return false;
    }
    return true;
  }
  return false;
}

function split(level: Level, active: Set<Polygon>, ids: Map<string, number>): [Level, Set<Polygon>] {
  const points = new Map<number, Point>();
  const faces: Polygon[] = [];
  const children = new Set<Polygon>();
  const sharp = new Set<string>();
  const support = new Set<Polygon>();
  const needed = new Set<number>();
  for (const face of active)
    for (const id of face.v) {
      needed.add(id);
      for (const side of level.fans.get(id)!.faces) support.add(side);
    }

  function intern(key: string): number {
    let id = ids.get(key);
    if (id === undefined) {
      id = ids.size;
      ids.set(key, id);
    }
    return id;
  }

  function midpoint(a: number, b: number): number {
    const key = pair(a, b);
    const id = intern(key);
    if (!points.has(id)) {
      const edge = level.edges.get(key)!;
      const samples = [level.points.get(a)!, level.points.get(b)!];
      if (edge.sharp) {
        sharp.add(pair(a, id));
        sharp.add(pair(b, id));
      } else {
        for (const side of edge.sides) samples.push(level.centers.get(side)!);
      }
      points.set(id, mean(samples));
    }
    return id;
  }

  for (const face of support) {
    const { v } = face;
    const center = intern("f" + v.join(":"));
    points.set(center, level.centers.get(face)!);
    for (const [i, a] of v.entries()) {
      const b = at(v, i + 1), c = at(v, i - 1);
      if (!needed.has(a) && !needed.has(b) && !needed.has(c)) continue;
      if (!points.has(a)) points.set(a, move(level, a, false));
      const child: Polygon = {
        face: face.face, corner: v.length === 4 ? face.corner : i,
        v: [a, midpoint(a, b), center, midpoint(c, a)],
      };
      faces.push(child);
      if (active.has(face)) children.add(child);
    }
  }
  return [ring(points, faces, sharp), children];
}

/**
 * Retain the leaves of the preceding evaluation of this topology. An edited
 * point can reach exactly the source patches whose one-ring contains it.
 * Midpoint identities survive edits so a reused coarse leaf can still join
 * a newly refined neighbor.
 */
export function prepareCage(): (
  cage: IAutoMoviePartCage, issues: ModelIssues, path: Path,
  rebuilt?: (face: string) => void,
) => IAutoMovieMesh | null {
  let previous = "";
  let coordinates: Point[] = [];
  const ids = new Map<string, number>();
  const leaves = new Map<string, Leaf[]>();
  return (cage, issues, path, rebuilt) => {
    const names = Object.keys(cage.vertices).sort(compareCodeUnits);
    const keys = Object.keys(cage.faces).sort(compareCodeUnits);
    const indices = new Map(names.map((name, i) => [name, i]));
    const points = new Map<number, Point>();
    const faces: Polygon[] = [];
    const sharp = new Map<string, string>();
    const start = issues.errors.length;
    function fail(group: string, key: string, reason: string): void {
      issues.tell("model.assembly", "range", [...path, group, key], reason, key);
    }
    if (!(cage.deviation > 0 && Number.isFinite(cage.deviation)))
      issues.tell("model.assembly", "range", [...path, "deviation"], "Expected a positive finite cage deviation.", cage.deviation);
    if (!keys.length)
      issues.tell("model.assembly", "range", [...path, "faces"], "A cage needs at least one face.");
    for (const [i, name] of names.entries()) {
      const p = cage.vertices[name]!;
      if (!name || !p.every(Number.isFinite)) fail("vertices", name, "Expected a named finite vertex.");
      points.set(i, p);
    }
    for (const face of keys) {
      const row = cage.faces[face]!;
      if (!face || row.length < 3 || new Set(row).size !== row.length)
        fail("faces", face, "Expected a named polygon with at least three distinct vertices.");
      for (const [i, name] of row.entries())
        if (!indices.has(name))
          issues.tell("model.assembly", "reference", [...path, "faces", face, i], "Unknown cage vertex.", name);
      faces.push({ face, corner: null, v: row.map((name) => indices.get(name)!) });
    }
    for (const [name, [a, b]] of Object.entries(cage.sharp ?? {})) {
      if (!indices.has(a) || !indices.has(b)) {
        issues.tell("model.assembly", "reference", [...path, "sharp", name], "Unknown sharp edge endpoint.", !indices.has(a) ? a : b);
        continue;
      }
      const key = pair(indices.get(a)!, indices.get(b)!);
      if (!name || sharp.has(key)) fail("sharp", name, "Each sharp edge needs one unique name.");
      sharp.set(key, name);
    }
    if (issues.errors.length !== start) return null;
    let level = ring(points, faces, new Set(sharp.keys()));
    if (!validate(level, names, sharp, issues, path)) return null;
    const topology = JSON.stringify([names, faces, [...sharp.keys()].sort(compareCodeUnits), cage.deviation]);
    if (previous !== topology) {
      ids.clear();
      leaves.clear();
      coordinates = [];
      for (const i of points.keys()) ids.set("v" + i, i);
    }
    const active = new Set<Polygon>();
    for (const [i, p] of points) {
      const old = coordinates[i];
      if (old && p.every((x, k) => Object.is(x, old[k]))) continue;
      for (const side of level.fans.get(i)!.faces)
        for (const j of side.v)
          for (const face of level.fans.get(j)!.faces) active.add(face);
    }
    previous = topology;
    coordinates = [...points.values()].map(([x, y, z]) => [x, y, z]);
    for (const face of active) {
      leaves.set(face.face, []);
      rebuilt?.(face.face);
    }
    const flat = new Set<string>();
    let pending = active;
    for (let depth = 0; pending.size > 0; ++depth) {
      const next = new Set<Polygon>();
      const limits = new Map<number, Point>();
      for (const polygon of pending) {
        const { v } = polygon;
        if (depth === 0 && v.some((id) => level.fans.get(id)!.faces.some((f) => f.v.length !== 4))) {
          if (fixedPanel(level, v)) flat.add(polygon.face);
          next.add(polygon);
          continue;
        }
        const samples = v.map((id) => {
          if (!limits.has(id)) limits.set(id, move(level, id, true));
          return limits.get(id)!;
        });
        if (flat.has(polygon.face) || errorBound(level, polygon, samples) <= cage.deviation) {
          leaves.get(polygon.face)!.push({
            polygon, points: samples,
            sharp: v.map((id, i) => level.edges.get(pair(id, at(v, i + 1)))!.sharp),
          });
        } else next.add(polygon);
      }
      if (!next.size) break;
      if (depth >= 26 || next.size > 100000) {
        previous = "";
        fail("faces", next.values().next().value!.face, "The requested deviation exceeds the available cage refinement budget.");
        return null;
      }
      [level, pending] = split(level, next, ids);
    }
    return emit(keys.flatMap((key) => leaves.get(key)!), ids, issues, path);
  };
}

/** Join the limit samples across smooth edges. Each sharp fan gets its own drawing normal. */
function emit(leaves: Leaf[], ids: Map<string, number>, issues: ModelIssues, path: Path): IAutoMovieMesh | null {
  const locations = new Map<number, Point>();
  for (const leaf of leaves)
    for (const [i, id] of leaf.polygon.v.entries()) locations.set(id, leaf.points[i]!);
  const parent: number[] = [];
  const coords: Point[] = [];
  const edges = new Map<string, number>();
  const faces: { face: string; corner: number | null; ring: number[] }[] = [];
  function root(i: number): number {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]!]!;
      i = parent[i]!;
    }
    return i;
  }
  function sample(p: Point): number {
    parent.push(coords.length);
    return coords.push(p) - 1;
  }
  for (const { polygon: { face, corner, v }, sharp } of leaves) {
    const row: number[] = [];
    function edge(a: number, b: number, cut: boolean): void {
      const mid = ids.get(pair(a, b));
      if (mid !== undefined && locations.has(mid)) {
        edge(a, mid, cut);
        edge(mid, b, cut);
        return;
      }
      const i = sample(locations.get(a)!);
      row.push(i);
      if (!cut) edges.set(a + ":" + b, i);
    }
    for (const [i, a] of v.entries()) edge(a, at(v, i + 1), sharp[i]!);
    faces.push({ face, corner, ring: row });
  }

  const next: number[] = [];
  for (const face of faces)
    for (const [i, index] of face.ring.entries()) next[index] = at(face.ring, i + 1);
  for (const [key, i] of edges) {
    const k = key.indexOf(":");
    const opposite = edges.get(key.slice(k + 1) + ":" + key.slice(0, k));
    if (opposite !== undefined) parent[root(i)] = root(next[opposite]!);
  }
  const positions: number[] = [], normals: number[] = [], indices: number[] = [];
  const vertices = new Map<number, number>();
  const ranges: NonNullable<IAutoMovieMesh["faceRanges"]>[number][] = [];
  function index(corner: number): number {
    const key = root(corner);
    let result = vertices.get(key);
    if (result === undefined) {
      result = positions.length / 3;
      vertices.set(key, result);
      positions.push(...coords[key]!);
      normals.push(0, 0, 0);
    }
    return result;
  }
  function triangle(i: number, j: number, k: number): void {
    const a = coords[i]!, b = coords[j]!, c = coords[k]!;
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
    const u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2];
    for (const point of [i, j, k]) {
      const id = index(point);
      indices.push(id);
      normals[3 * id]! += y * w - z * v;
      normals[3 * id + 1]! += z * u - x * w;
      normals[3 * id + 2]! += x * v - y * u;
    }
  }
  for (const [n, { face, corner, ring }] of faces.entries()) {
    const first = indices.length / 3;
    if (ring.length === 4) {
      triangle(ring[0]!, ring[1]!, ring[2]!);
      triangle(ring[0]!, ring[2]!, ring[3]!);
    } else {
      const center = sample(mean(leaves[n]!.points));
      for (const [i, a] of ring.entries()) triangle(a, at(ring, i + 1), center);
    }
    const last = ranges.at(-1);
    if (last && last.face === face && last.corner === corner)
      ranges[ranges.length - 1] = { ...last, count: indices.length / 3 - last.first };
    else ranges.push({ face, corner, first, count: indices.length / 3 - first });
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i]!, y = normals[i + 1]!, z = normals[i + 2]!;
    const length = Math.sqrt(x * x + y * y + z * z);
    if (!(length > 0 && Number.isFinite(length))) {
      const t = Math.floor(indices.indexOf(i / 3) / 3);
      issues.tell("model.assembly", "range", [...path, "faces", ranges.find((r) => r.first + r.count > t)!.face],
        "Degenerate cage normal after refinement.");
      return null;
    }
    normals[i]! /= length;
    normals[i + 1]! /= length;
    normals[i + 2]! /= length;
  }
  const mesh: IAutoMovieMesh = { positions, normals, indices, uvs: null, skin: null, faceRanges: ranges };
  const hit = prepareMeshSelfContact(mesh)(positions).crossings[0];
  if (hit) {
    const source = (i: number): string => ranges.find((r) => r.first + r.count > i)!.face;
    issues.tell("model.assembly", "conflict", [...path, "faces", source(hit.triangle)],
      `Refined cage crosses face "${source(hit.other)}".`, source(hit.other));
    return null;
  }
  return mesh;
}
