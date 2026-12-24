import type {
  IAutoMovieEnvironmentBuilding, IAutoMovieEnvironmentFinish, IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentWallReference, IAutoMovieVector3,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";

// Split collinear wall runs at every meeting vertex. Clockwise outer
// rings put the room on the right and the wall's outward +Z on the left.
export function buildingWalls(
  entry: string, building: IAutoMovieEnvironmentBuilding, level: IAutoMovieEnvironmentLevel,
): {
  rooms: Map<string, IAutoMovieVector3[][]>;
  walls: {
    a: IAutoMovieEnvironmentPlanPoint;
    b: IAutoMovieEnvironmentPlanPoint;
    from: string;
    to: string | null;
    length: number;
    thickness: number;
    finish: IAutoMovieEnvironmentFinish;
  }[];
  find: (ref: IAutoMovieEnvironmentWallReference) => {
    a: IAutoMovieEnvironmentPlanPoint;
    b: IAutoMovieEnvironmentPlanPoint;
    from: string;
    to: string | null;
    length: number;
    thickness: number;
    finish: IAutoMovieEnvironmentFinish;
  }[];
  along: (id: string, a: IAutoMovieEnvironmentPlanPoint, b: IAutoMovieEnvironmentPlanPoint) => {
    a: IAutoMovieEnvironmentPlanPoint;
    b: IAutoMovieEnvironmentPlanPoint;
    from: string;
    to: string | null;
    length: number;
    thickness: number;
    finish: IAutoMovieEnvironmentFinish;
  }[];
  inset: (id: string, ring: IAutoMovieVector3[], side?: number) => IAutoMovieVector3[];
} {
  type Point = IAutoMovieEnvironmentPlanPoint;
  interface IRun {
    a: Point; b: Point; from: string; to: string | null; length: number;
    thickness: number; finish: IAutoMovieEnvironmentFinish;
  }
  const path = ["entries", entry, "content", "levels", level.id];
  const rooms: Map<string, IAutoMovieVector3[][]> = new Map();
  const vertices: Point[] = [];
  const walls: IRun[] = [];
  /** The same runs under the coordinates of their two ends. */
  const drawn: IPathTree<number, IRun> = { next: new Map() };
  if (!level.rooms.length) throw new EnvironmentFault([...path, "rooms"], "A storey needs a room");
  for (const room of level.rooms) {
    const field = [...path, "rooms", room.id];
    if (rooms.has(room.id)) throw new EnvironmentFault(field, "Duplicate room");
    const { boundary, holes } = environmentOutline(room.outline, environmentFrame());
    const rings = [boundary, ...holes];
    for (const [i, ring] of rings.entries()) {
      const area: number = ring.reduce((sum: number, p: Point, j: number): number => {
        const q = ring[(j + 1) % ring.length]!;
        return sum + p.x * q.z - p.z * q.x;
      }, 0);
      // Signed polygon area sum can overflow to Infinity on huge coordinates.
      if (!area || Math.abs(area) === Infinity) throw new EnvironmentFault([...field, "outline"], "Invalid room area");
      if ((area > 0) === (i === 0)) ring.reverse();
      vertices.push(...ring);
    }
    const inside = interior(rings);
    for (const other of rooms.values()) {
      const previous = interior(other);
      if (boundary.some(previous) || other[0]!.some(inside))
        throw new EnvironmentFault([...field, "outline"], "Overlapping room interiors");
    }
    rooms.set(room.id, rings);
  }
  for (const [id, rings] of rooms) for (const ring of rings) for (const [i, start] of ring.entries()) {
    const end = ring[(i + 1) % ring.length]!;
    const ordered = vertices.filter((p) => contains(start, end, p))
      .sort((a, b) => distance(start, a) - distance(start, b));
    for (let j: number = 1; j < ordered.length; ++j) {
      const a: Point = ordered[j - 1]!;
      const b: Point = ordered[j]!;
      const length: number = distance(a, b);
      if (!length) continue;
      const prior = pathValue(drawn, [b.x, b.z, a.x, a.z]);
      if (pathValue(drawn, [a.x, a.z, b.x, b.z]) || prior?.to || (prior && prior.from === id))
        throw new EnvironmentFault([...path, "rooms", id, "outline"], "Overlapping room interiors");
      if (prior) {
        prior.to = id;
        continue;
      }
      for (const other of walls)
        if (orientation(a, b, other.a) * orientation(a, b, other.b) < 0 &&
          orientation(other.a, other.b, a) * orientation(other.a, other.b, b) < 0)
          throw new EnvironmentFault([...path, "rooms", id, "outline"], "Crossing room boundaries");
      const run: IRun = { a, b, from: id, to: null, length,
        thickness: building.wallThickness, finish: building.finish };
      walls.push(run);
      pathNode(drawn, [a.x, a.z, b.x, b.z]).value = run;
    }
  }
  for (const [i, spec] of (level.walls ?? []).entries()) {
    const matches = find(spec);
    if (!matches.length || (spec.thickness !== undefined && spec.thickness <= 0))
      throw new EnvironmentFault([...path, "walls", i], "Invalid wall reference or thickness");
    for (const wall of matches) {
      wall.thickness = spec.thickness ?? wall.thickness;
      wall.finish = spec.finish ?? wall.finish;
    }
  }
  return { rooms, walls, find, along, inset };

  function find(ref: IAutoMovieEnvironmentWallReference): IRun[] {
    if (ref.from === ref.to) return [];
    return walls.filter((wall: IRun): boolean => {
      if (!(wall.from === ref.from && wall.to === ref.to) &&
        !(wall.from === ref.to && wall.to === ref.from)) return false;
      const edge = ref.edge;
      return !edge || (contains(wall.a, wall.b, edge.from) && contains(wall.a, wall.b, edge.to) &&
        distance(edge.from, edge.to) > 0);
    });
  }

  /** The runs of a room between two corners of its outline. */
  function along(id: string, a: Point, b: Point): IRun[] {
    return walls.filter((wall) => (wall.from === id || wall.to === id) &&
      contains(a, b, wall.a) && contains(a, b, wall.b));
  }

  // Pascal Editor d1a23f1d packages/core/src/systems/wall/wall-mitering.ts:316-365.
  function inset(id: string, ring: IAutoMovieVector3[], side: number = 1): IAutoMovieVector3[] {
    const lines = ring.map((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const length = distance(p, q);
      const x: number = (q.z - p.z) / length;
      const z: number = (p.x - q.x) / length;
      const runs = along(id, p, q);
      if (!runs.length || runs.some((wall) => wall.thickness !== runs[0]!.thickness))
        throw new EnvironmentFault([...path, "rooms", id, "outline"], "Split the wall at each thickness change");
      return { x, z, distance: side * runs[0]!.thickness / 2 };
    });
    return ring.map((p, i) => {
      const a = lines[(i + ring.length - 1) % ring.length]!;
      const b = lines[i]!;
      const d: number = a.x * b.z - a.z * b.x;
      if (!d && (a.distance !== b.distance || a.x !== b.x || a.z !== b.z))
        throw new EnvironmentFault([...path, "rooms", id, "outline"], "Inconsistent adjacent walls");
      return { x: p.x + (d ? (a.distance * b.z - b.distance * a.z) / d : a.distance * a.x), y: 0,
        z: p.z + (d ? (b.distance * a.x - a.distance * b.x) / d : a.distance * a.z) };
    });
  }

  function orientation(a: Point, b: Point, p: Point): number {
    return orientSolidChart([a.x, a.z], [b.x, b.z], [p.x, p.z]);
  }
  function distance(a: Point, b: Point): number {
    return Math.hypot(b.x - a.x, b.z - a.z);
  }
  function contains(a: Point, b: Point, p: Point): boolean {
    return p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x) &&
      p.z >= Math.min(a.z, b.z) && p.z <= Math.max(a.z, b.z) && !orientation(a, b, p);
  }
  function interior(rings: IAutoMovieVector3[][]): (p: Point) => boolean {
    const outer = prepareSurfaceContainsPoint(rings[0]!, false);
    const holes = rings.slice(1).map((ring) => prepareSurfaceContainsPoint(ring));
    return (p: Point): boolean => outer(p) && !holes.some((hole) => hole(p));
  }
}
