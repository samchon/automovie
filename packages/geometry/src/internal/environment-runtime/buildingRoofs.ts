import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRoof,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { footprintDoubleArea } from "../space-footprint/footprintDoubleArea";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IRoomFace } from "./IRoomFace";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IPlanSlope } from "./IPlanSlope";
import type { buildingWalls } from "./buildingWalls";
import { environmentFrame } from "./environmentFrame";
import { environmentOutline } from "./environmentOutline";
import type { environmentSlab } from "./environmentSlab";
import { keepAbove } from "./keepAbove";
import { planHeight } from "./planHeight";
import { planPieces } from "./planPieces";
import { slabReleases } from "./slabReleases";
import { wallReach } from "./wallReach";

/**
 * Lay each roof as the lowest of the planes that climb inward from its edges, and
 * run the outer walls of the storey below up to it.
 *
 * Over a convex outline each plane is the lowest on one convex part, so the roof is a
 * slab for each plane, and a wall is cut where it passes from one plane under another.
 */
export function buildingRoofs(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentBuilding,
  storeys: readonly {
    readonly level: IAutoMovieEnvironmentLevel; readonly y: number; readonly plan: ReturnType<typeof buildingWalls>;
  }[],
  raise: (path: IAutoMovieEnvironmentAnchor["path"], kind: string, finish: IAutoMovieEnvironmentFinish,
    corners: Parameters<typeof environmentSlab>[2], carrier: IAutoMovieEnvironmentLevel | undefined,
    panel?: { face: string; massKg: number | null }) => void,
): Map<IAutoMovieEnvironmentLevel, IRoomFace[]> {
  const covers = new Map<IAutoMovieEnvironmentLevel, IRoomFace[]>();
  const seen = new Set<string>();
  for (const roof of body.roofs ?? []) {
    const field = ["entries", id, "content", "roofs", roof.id];
    builder.attempt(field, () => {
      if (!roof.id || seen.has(roof.id))
        throw new RangeError("Duplicate or empty roof id");
      seen.add(roof.id);
      lay(roof, field);
    });
  }

  return covers;

  function lay(
    { id: name, outline, slopes, thickness, finish = body.finish, height, releases }: IAutoMovieEnvironmentRoof,
    field: string[],
  ): void {
    if (thickness <= 0)
      throw new EnvironmentFault([...field, "thickness"], "Expected positive roof thickness");
    const { boundary: plan, holes } = environmentOutline(outline, environmentFrame());
    const origin = plan[0]!;
    const boundary = plan.map((p) => ({ x: p.x - origin.x, z: p.z - origin.z }));
    const eps: number = placeWeldDistance(boundary);
    const turn: number = footprintDoubleArea(plan, "z");
    const names: readonly string[] = outline.type === "rectangle"
      ? ["-z", "+x", "+z", "-x"]
      : boundary.map((_, i) => String(i));
    /** How far inside each edge a point lies. */
    const edges: readonly IPlanSlope[] = boundary.map((a, i) => {
      const b = boundary[(i + 1) % boundary.length]!;
      const length: number = horizontalDistance(a, b) * Math.sign(turn);
      if (!length)
        throw new EnvironmentFault([...field, "outline"], "Expected a roof with an area and no corner stated twice in a row");
      const [x, z]: [number, number] = [
        (a.z - b.z) / length,
        (b.x - a.x) / length,
      ];
      return { x, z, at: -x * a.x - z * a.z };
    });
    if (
      holes.length ||
      edges.some((edge) => boundary.some((p) => planHeight(edge, p) < -eps))
    )
      throw new EnvironmentFault([...field, "outline"], "A roof lies over a convex area without holes", undefined,
        "Give a roof for each convex part of the outline.");
    for (const key of Object.keys(slopes)) if (!names.includes(key))
      builder.report(new EnvironmentFault([...field, "slopes", key], "Unknown edge of the outline", { kind: "alternatives", values: [...names] }));
    const tops: readonly number[] = storeys.map(
      ({ level, y }) => y + level.height + (level.open ? 0 : body.slabThickness),
    );
    const base: number = height ?? (tops.length ? Math.max(...tops) : 0);
    const planes: readonly IPlanSlope[] = edges.flatMap((edge, i) => {
      const climb: number | undefined = slopes[names[i]!];
      return climb === undefined
        ? []
        : [{ x: edge.x * climb, z: edge.z * climb, at: edge.at * climb + base }];
    });
    if (!planes.length)
      throw new EnvironmentFault([...field, "slopes"], "A roof needs an edge from which it climbs");

    // The highest storey that ends no higher than the eaves carries the roof.
    const carrier: number = tops.reduce(
      (last, top, i) => top <= base + eps && (last < 0 || tops[last]! < top) ? i : last,
      -1,
    );
    const storey = storeys[carrier];
    const panels: IRoomFace[] = [];
    let count: number = 0;
    const areas = releases?.length ? planes.map((_, i) => under(boundary, i)) : undefined;
    const hosts = areas?.map((area) => ({
      outer: area.map((p) => ({ x: p.x + origin.x, y: p.z + origin.z })),
    }));
    const cuts = hosts && slabReleases(releases!, hosts.filter((_, i) => spans(areas![i]!)),
      [], thickness, field, builder.report);
    for (const [i, plane] of planes.entries()) {
      const area = areas?.[i] ?? under(boundary, i);
      if (!spans(area)) continue;
      const corners = area.map((p) => {
        const low = planHeight(plane, p);
        return { x: p.x + origin.x, z: p.z + origin.z, low, high: low + thickness };
      });
      const norm = hypotBinary64(1, hypotBinary64(plane.x, plane.z));
      panels.push({
        id: "roofs/" + name + "/" + panels.length, kind: "ceiling", behind: null,
        outline: corners.map(({ x, z, low }) => ({ x, y: low, z })),
        holes: [], openings: [], material: finish.material ?? null,
        normal: { x: plane.x / norm, y: -1 / norm, z: plane.z / norm },
      });
      const host = hosts?.[i];
      const pieces = host && cuts?.get(host);
      if (!host || !pieces?.length) {
        put("roof", finish, corners);
        continue;
      }
      const rest = combinePlanarRegions([host], pieces, "difference");
      if (!rest.success) {
        builder.report(new EnvironmentFault([...field, "releases"], rest.errors[0]!.reason));
        put("roof", finish, corners);
        continue;
      }
      const lift = (ring: readonly IAutoMovieVector2[]) => ring.map(({ x, y: z }) =>
        ({ x, z, y: planHeight(plane, { x: x - origin.x, z: z - origin.z }) }));
      const slab = ({ x, y, z }: { x: number; y: number; z: number }) => ({ x, z, low: y, high: y + thickness });
      for (const { outer, holes } of rest.value)
        for (const part of planPieces(lift(outer), holes?.map(lift))) put("roof", finish, part.map(slab));
      for (const piece of pieces)
        raise([id, "roofs", name, "releases", piece.id], "roof", finish, lift(piece.outer).map(slab), storey?.level,
          { face: panels.at(-1)!.id, massKg: piece.massKg });
    }
    if (!storey) return;
    if (storey.level.open) covers.set(storey.level, [...(covers.get(storey.level) ?? []), ...panels]);
    const low: number = tops[carrier]!;
    for (const wall of storey.plan.walls) {
      if (wall.to !== null || !wall.thickness) continue;
      const [x, z]: [number, number] = [
        (wall.b.x - wall.a.x) / wall.length,
        (wall.b.z - wall.a.z) / wall.length,
      ];
      const angle: number = wall.lean * Math.PI / 180;
      const up: number = (low - storey.y) / cosBinary64(angle);
      // It goes on upright from where the wall below ends.
      const foothold = (
        end: 0 | 1,
        side: number,
      ): IAutoMovieEnvironmentPlanPoint => {
        const off: number = side * wall.thickness / 2;
        const along: number = wallReach(wall, up, off)[end];
        const across: number = up * sinBinary64(angle) + off;
        return {
          x: wall.a.x - origin.x + x * along - z * across,
          z: wall.a.z - origin.z + z * along + x * across,
        };
      };
      let foot: IAutoMovieEnvironmentPlanPoint[] = [
        foothold(0, -1),
        foothold(1, -1),
        foothold(1, 1),
        foothold(0, 1),
      ];
      for (const edge of edges) foot = keepAbove(foot, edge);
      // Follow the top edges of the uncut wall. Its windows stay reserved even
      // where they reach above the eaves, and lower parapets still meet the roof.
      const along = (wall.a.x - origin.x) * x + (wall.a.z - origin.z) * z;
      for (const [j, a] of wall.outline.entries()) {
        const b = wall.outline[(j + 1) % wall.outline.length]!;
        if (a.x <= b.x) continue;
        let strip = foot;
        if (b.x > 0) strip = keepAbove(strip, { x, z, at: -along - b.x });
        if (a.x < wall.length) strip = keepAbove(strip, { x: -x, z: -z, at: along + a.x });
        const slope = (a.y - b.y) * cosBinary64(angle) / (a.x - b.x);
        const start = ((!storey.level.open || wall.lean) && Math.max(a.y, b.y) <= up)
          ? { x: 0, z: 0, at: low }
          : { x: x * slope, z: z * slope, at: storey.y + b.y * cosBinary64(angle) - slope * (along + b.x) };
        for (const [i, plane] of planes.entries()) {
          const area = keepAbove(under(strip, i), {
            x: plane.x - start.x, z: plane.z - start.z, at: plane.at - start.at,
          });
          if (!spans(area)) continue;
          const corners = area.map((p) => {
            const low = planHeight(start, p);
            const high = planHeight(plane, p);
            return { x: p.x + origin.x, z: p.z + origin.z, low, high: high - low > eps ? high : low };
          });
          if (corners.some((c) => c.high > c.low)) put("wall", wall.finish, corners);
        }
      }
    }

    function put(
      kind: string,
      face: IAutoMovieEnvironmentFinish,
      corners: Parameters<typeof environmentSlab>[2],
    ): void {
      raise([id, "roofs", name, String(count++)], kind, face, corners, storey?.level);
    }

    /** The part of an area over which one plane is the lowest. Of two equal planes the first holds. */
    function under(
      area: readonly IAutoMovieEnvironmentPlanPoint[],
      index: number,
    ): IAutoMovieEnvironmentPlanPoint[] {
      const own = planes[index]!;
      let rest: IAutoMovieEnvironmentPlanPoint[] = [...area];
      for (const [i, other] of planes.entries()) {
        if (i === index) continue;
        const above: IPlanSlope = {
          x: other.x - own.x,
          z: other.z - own.z,
          at: other.at - own.at,
        };
        if (above.x || above.z) rest = keepAbove(rest, above);
        else if (above.at < 0 || above.at === 0 && i < index) return [];
      }
      return rest;
    }

    /** Whether an area is wider than the distance within which two places are one. */
    function spans(area: readonly IAutoMovieEnvironmentPlanPoint[]): boolean {
      let twice: number = 0;
      let around: number = 0;
      for (const [i, p] of area.entries()) {
        const q = area[(i + 1) % area.length]!;
        twice +=
          (p.x -
          area[0]!.x) * (q.z -
          area[0]!.z) - (p.z -
          area[0]!.z) * (q.x -
          area[0]!.x);
        around += horizontalDistance(p, q);
      }
      return Math.abs(twice) > eps * around;
    }
  }
}
