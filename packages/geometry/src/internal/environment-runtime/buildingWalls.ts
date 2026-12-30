import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentWallReference,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import { footprintDoubleArea } from "../space-footprint/footprintDoubleArea";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IWallRun } from "./IWallRun";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import { faceRing } from "./faceRing";
import { planBounds } from "./planBounds";
import { planEdgePoints } from "./planEdgePoints";
import { wallEnds } from "./wallEnds";

// Split collinear wall runs at every meeting vertex. Clockwise outer
// rings put the room on the right and the wall's outward +Z on the left.
// Rooms that overlap keep a run each, so both stand as they are drawn.
/** @reference [Pascal Editor](https://github.com/pascalorg/editor): the miter of walls */
export function buildingWalls(
  builder: Pick<IEnvironmentBuilder, "attempt" | "report">,
  entry: string, building: IAutoMovieEnvironmentBuilding, level: IAutoMovieEnvironmentLevel,
): {
  rooms: Map<string, IAutoMovieVector3[][]>;
  walls: IWallRun[];
  centres: Map<string, IAutoMovieEnvironmentPlanPoint>;
  find: (ref: IAutoMovieEnvironmentWallReference) => IWallRun[];
  along: (
    id: string,
    a: IAutoMovieEnvironmentPlanPoint,
    b: IAutoMovieEnvironmentPlanPoint,
  ) => IWallRun[];
  inset: (
    id: string,
    ring: IAutoMovieVector3[],
    side?: number,
  ) => IAutoMovieVector3[];
} {
  type Point = IAutoMovieEnvironmentPlanPoint;
  const path = ["entries", entry, "content", "levels", level.id];
  const rooms: Map<string, IAutoMovieVector3[][]> = new Map();
  const centres = new Map<string, Point>();
  const named = new Map<string, Point[]>();
  const samples = new Set<Point>();
  const arcJoints = new Set<IAutoMovieVector3>();
  const byRoom = new Map<string, IWallRun[]>();
  const walls: IWallRun[] = [];
  /** The same runs under the coordinates of their two ends. */
  const drawn: IPathTree<number, IWallRun> = { next: new Map() };
  /** Rooms whose outline is reported already. */
  const reported = new Set<string>();
  /** Half the thickness along each side of a ring, and its outward normal. */
  const lines: Map<IAutoMovieVector3[], { x: number; z: number; distance: number }[]> = new Map();
  if (!level.rooms.length)
    builder.report(new EnvironmentFault([...path, "rooms"], "A storey needs a room"));
  for (const room of level.rooms) builder.attempt([...path, "rooms", room.id, "outline"], () => {
    if (rooms.has(room.id))
      throw new EnvironmentFault([...path, "rooms", room.id], "Duplicate room");
    if (!["edges", "polygon", "rectangle"].includes(room.outline.type))
      throw new EnvironmentFault([...path, "rooms", room.id, "outline", "type"], "Unknown room outline");
    const { boundary, holes } = room.outline.type === "edges"
      ? { boundary: namedRing(room.outline.edges), holes: [] }
      : environmentOutline(room.outline, environmentFrame());
    // A corner stated twice in a row has no side between.
    const rings = [boundary, ...holes].map((ring) => ring.filter((p, i) => {
      const last = ring[(i || ring.length) - 1]!;
      return p.x !== last.x || p.z !== last.z;
    }));
    for (const [i, ring] of rings.entries()) {
      const area: number = footprintDoubleArea(ring, "z");
      // Signed polygon area sum can overflow to Infinity on huge coordinates.
      if (!area || Math.abs(area) === Infinity)
        throw new RangeError("Invalid room area");
      if ((area > 0) === (i === 0)) ring.reverse();
    }
    rooms.set(room.id, rings);
    byRoom.set(room.id, []);
  });
  // A room can only contribute a vertex, crossing or shared side where its bounds meet.
  const entries = [...rooms].map(([id, rings], index) => ({
    id, rings, index, bounds: planBounds(rings.flat(), 0), inside: interior(rings),
  }));
  const nearby = collisionIndex(entries);
  for (const { id, rings, bounds, index, inside } of entries) {
    const candidates = nearby(bounds);
    const vertices: Point[] = [];
    for (const other of candidates) {
      for (const ring of other.rings) vertices.push(...ring);
      if (other.index < index && (rings[0]!.some(other.inside) || other.rings[0]!.some(inside)))
        conflict(id, "Overlapping room interiors");
    }
    for (const ring of rings) for (const [i, start] of ring.entries()) {
      const end = ring[(i + 1) % ring.length]!;
      const ordered = vertices.filter((p) => contains(start, end, p))
        .sort((a, b) => distance(start, a) - distance(start, b));
      for (let j: number = 1; j < ordered.length; ++j) {
        const a: Point = ordered[j - 1]!;
        const b: Point = ordered[j]!;
        const length: number = distance(a, b);
        if (!length) continue;
        const prior = pathValue(drawn, [b.x, b.z, a.x, a.z]);
        const node = pathNode(drawn, [a.x, a.z, b.x, b.z]);
        const doubled: boolean = !!node.value ||
          !!prior?.to ||
          prior?.from === id;
        if (doubled) conflict(id, "Overlapping room interiors");
        else if (prior) {
          prior.to = id;
          byRoom.get(id)!.push(prior);
          continue;
        }
        if (candidates.some((room) => byRoom.get(room.id)!.some((other) =>
          orientation(a, b, other.a) * orientation(a, b, other.b) < 0 &&
          orientation(other.a, other.b, a) * orientation(other.a, other.b, b) < 0)))
          conflict(id, "Crossing room boundaries");
        const run: IWallRun = {
          a,
          b,
          from: id,
          to: null,
          length,
          thickness: building.wallThickness,
          finish: building.finish,
          lean: 0,
          outline: [],
          ends: [
            { y: 0, z: 0 },
            { y: 0, z: 0 },
          ],
        };
        walls.push(run);
        byRoom.get(id)!.push(run);
        node.value ??= run;
      }
    }
  }
  for (const [i, spec] of (level.walls ?? []).entries()) {
    const matches = find(spec);
    const thickness: number | undefined = spec.thickness !== undefined && spec.thickness <= 0
      ? undefined
      : spec.thickness;
    if (!matches.length || thickness !== spec.thickness)
      builder.report(new EnvironmentFault([...path, "walls", i], "Invalid wall reference or thickness"));
    const upright: boolean = spec.lean !== undefined &&
      Math.abs(spec.lean) >= 90;
    if (upright)
      builder.report(new EnvironmentFault([...path, "walls", i, "lean"], "A wall leans less than 90 degrees"));
    const face = spec.outline && faceRing(spec.outline);
    if (face === null)
      builder.report(new EnvironmentFault([...path, "walls", i, "outline"], "The face of a wall needs an area"));
    for (const wall of matches) {
      const behind: boolean = spec.from !== wall.from;
      wall.thickness = thickness ?? wall.thickness;
      wall.finish = spec.finish ?? wall.finish;
      if (spec.lean !== undefined && !upright)
        wall.lean = behind ? -spec.lean : spec.lean;
      if (face) wall.outline = (behind && faceRing(face, wall.length)) || face;
      if (spec.releases?.length) {
        wall.releases = spec.releases.map((rel) => {
          const ring = faceRing(rel.outline);
          const oriented = ring && behind ? faceRing(ring, wall.length) : ring;
          return oriented ? { ...rel, outline: oriented } : rel;
        });
      }
    }
  }
  for (const wall of walls) if (!wall.outline.length) {
    const top: number = wall.lean
      ? level.height / cosBinary64(wall.lean * Math.PI / 180)
      : level.height;
    const [x, y]: [number, number] = [wall.length, top];
    const face: IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x, y: 0 },
      { x, y },
      { x: 0, y },
    ];
    wall.outline = face;
  }
  wallEnds(walls, (wall, reason) =>
    builder.report(
      new EnvironmentFault([...path, "rooms", wall.from, "outline"], reason),
    ),
  );
  return { rooms, walls, centres, find, along, inset };

  function conflict(id: string, reason: string): void {
    if (reported.has(id)) return;
    reported.add(id);
    builder.report(
      new EnvironmentFault([...path, "rooms", id, "outline"], reason),
    );
  }

  function edgePoints(name: string): Point[] {
    const known = named.get(name);
    if (known) return known;
    const edge = level.edges && Object.hasOwn(level.edges, name) ? level.edges[name] : undefined;
    if (!edge) throw new RangeError("Unknown plan edge " + name);
    const { points, centre } = planEdgePoints(edge);
    if (centre) {
      centres.set(name, centre);
      for (let i = 1; i + 1 < points.length; ++i) samples.add(points[i]!);
    }
    named.set(name, points);
    return points;
  }

  function namedRing(edges: readonly { edge: string; reverse?: boolean }[]): IAutoMovieVector3[] {
    const vertices: Point[] = [];
    for (const { edge, reverse } of edges) {
      const points = edgePoints(edge);
      const row = reverse ? [...points].reverse() : points;
      if (vertices.length && distance(vertices.at(-1)!, row[0]!))
        throw new RangeError("Plan edges do not meet at " + edge);
      vertices.push(...row.slice(vertices.length ? 1 : 0));
    }
    if (!vertices.length || distance(vertices[0]!, vertices.at(-1)!))
      throw new RangeError("Plan edges must close the room");
    vertices.pop();
    return vertices.map((p) => {
      const corner = { x: p.x, y: 0, z: p.z };
      if (samples.has(p)) arcJoints.add(corner);
      return corner;
    });
  }

  function find(ref: IAutoMovieEnvironmentWallReference): IWallRun[] {
    if (ref.from === ref.to) return [];
    const between = (byRoom.get(ref.from) ?? []).filter((wall: IWallRun): boolean =>
      (wall.from === ref.from && wall.to === ref.to) ||
      (wall.from === ref.to && wall.to === ref.from));
    if (typeof ref.edge === "string") {
      if (!level.edges || !Object.hasOwn(level.edges, ref.edge)) return [];
      const points = edgePoints(ref.edge);
      return ordered(between.filter((wall) => points.some((p, i) =>
        i > 0 && contains(points[i - 1]!, p, wall.a) && contains(points[i - 1]!, p, wall.b))));
    }
    if (!ref.edge) return ref.to === null ? between : ordered(between);
    const { from, to } = ref.edge;
    if (!distance(from, to)) return [];
    const straight = between.filter(
      (wall) => contains(wall.a, wall.b, from) && contains(wall.a, wall.b, to),
    );
    return straight.length ? straight : chain(between, from, to);
  }

  function ordered(rows: IWallRun[]): IWallRun[] {
    if (rows.length < 2) return rows;
    const starts = new Map(rows.map((row) => [row.a.x + "," + row.a.z, row]));
    const ends = new Set(rows.map((row) => row.b.x + "," + row.b.z));
    const result: IWallRun[] = [];
    let next = rows.find((row) => !ends.has(row.a.x + "," + row.a.z));
    while (next && result.length < rows.length) {
      result.push(next);
      next = starts.get(next.b.x + "," + next.b.z);
    }
    return result.length === rows.length ? result : rows;
  }

  /** The shorter chain of walls end to end that holds two points, in the order of their frames. */
  function chain(rows: readonly IWallRun[], p: Point, q: Point): IWallRun[] {
    let best: IWallRun[] = [];
    let least: number = Infinity;
    for (const [start, end] of [[p, q], [q, p]] as const)
      for (const first of rows) {
        if (!contains(first.a, first.b, start)) continue;
        const row: IWallRun[] = [first];
        let length: number = first.length;
        for (let last: IWallRun = first; !contains(last.a, last.b, end);) {
          const next = rows.find(
            (wall) => wall.a.x === last.b.x && wall.a.z === last.b.z && !row.includes(wall),
          );
          if (!next) {
            length = Infinity;
            break;
          }
          row.push(next);
          length += next.length;
          last = next;
        }
        if (length < least) [best, least] = [row, length];
      }
    return best;
  }

  /** The runs of a room between two corners of its outline. */
  function along(id: string, a: Point, b: Point): IWallRun[] {
    return (byRoom.get(id) ?? []).filter((wall) =>
      contains(a, b, wall.a) && contains(a, b, wall.b));
  }

  /**
   * Half the thickness along each side of a ring. Where walls in one line differ, the
   * whole line keeps clear of the thickest.
   */
  function sides(
    id: string,
    ring: IAutoMovieVector3[],
  ): { x: number; z: number; distance: number }[] {
    const known = lines.get(ring);
    if (known) return known;
    const rows = ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const length = distance(p, q);
      const runs = along(id, p, q);
      const thickness: number = runs.reduce(
        (most, wall) => Math.max(most, wall.thickness),
        0,
      );
      if (runs.some((wall) => wall.thickness !== thickness))
        conflict(id, "Split the wall at each thickness change");
      return {
        x: (q.z - p.z) / length,
        z: (p.x - q.x) / length,
        distance: thickness / 2,
      };
    });
    // Twice around, a line that runs over the first corner has met its thickest wall.
    for (let i: number = 0; i < 4 * rows.length; ++i) {
      const step: number = i < 2 * rows.length ? 1 : rows.length - 1;
      const a = rows[i * step % rows.length]!;
      const b = rows[(i * step + step) % rows.length]!;
      if (a.x * b.z - a.z * b.x || a.distance === b.distance) continue;
      conflict(id, "Inconsistent adjacent walls");
      b.distance = Math.max(a.distance, b.distance);
    }
    lines.set(ring, rows);
    return rows;
  }

  // Pascal Editor d1a23f1d packages/core/src/systems/wall/wall-mitering.ts:316-365.
  function inset(
    id: string,
    ring: IAutoMovieVector3[],
    side: number = 1,
  ): IAutoMovieVector3[] {
    const rows = sides(id, ring);
    const inner = ring.map((p, i) => {
      const a = rows[(i + ring.length - 1) % ring.length]!;
      const b = rows[i]!;
      const d: number = a.x * b.z - a.z * b.x;
      if (!d && (a.x !== b.x || a.z !== b.z))
        conflict(id, "Inconsistent adjacent walls");
      return {
        x: p.x + side * (d ? (a.distance * b.z - b.distance * a.z) / d : a.distance * a.x),
        y: 0,
        z: p.z + side * (d ? (b.distance * a.x - a.distance * b.x) / d : a.distance * a.z),
      };
    });
    if (side !== 1 || !arcJoints.size) return inner;
    // A mitre can pass the end of a sampled chord. Join the neighbouring offset
    // lines directly and keep a zero span for the hidden wall face.
    const active = ring.map((_, i) => i);
    for (let i = 0; i < active.length && active.length > 3;) {
      const index = active[i]!;
      const next = active[(i + 1) % active.length]!;
      const a = rows[active[(i + active.length - 1) % active.length]!]!;
      const b = rows[next]!;
      const p = inner[index]!;
      const q = inner[next]!;
      const dir = rows[index]!;
      const det = a.x * b.z - a.z * b.x;
      if ((!arcJoints.has(ring[index]!) && !arcJoints.has(ring[next]!)) ||
        (q.z - p.z) * dir.x - (q.x - p.x) * dir.z > 0 || !det) {
        ++i;
        continue;
      }
      const along = ((q.x - p.x) * b.x + (q.z - p.z) * b.z) / det;
      inner[next] = { x: p.x - a.z * along, y: 0, z: p.z + a.x * along };
      active.splice(i, 1);
      i = 0;
    }
    if (active.length !== ring.length) {
      const kept = new Set(active);
      for (let i = ring.length - 1, next = active[0]!; i >= 0; --i) {
        if (kept.has(i)) next = i;
        else inner[i] = inner[next]!;
      }
    }
    return inner;
  }

  function orientation(a: Point, b: Point, p: Point): number {
    return orientSolidChart([a.x, a.z], [b.x, b.z], [p.x, p.z]);
  }
  function distance(a: Point, b: Point): number {
    return hypotBinary64(b.x - a.x, b.z - a.z);
  }
  function contains(a: Point, b: Point, p: Point): boolean {
    return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x) &&
      p.z >= Math.min(a.z, b.z) && p.z <= Math.max(a.z, b.z) && !orientation(a, b, p);
  }
  function interior(rings: IAutoMovieVector3[][]): (p: Point) => boolean {
    const outer = prepareSurfaceContainsPoint(rings[0]!, false);
    const holes = rings.slice(1).map((ring) =>
      prepareSurfaceContainsPoint(ring),
    );
    return (p: Point): boolean => outer(p) && !holes.some((hole) => hole(p));
  }
}
