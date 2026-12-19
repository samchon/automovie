import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { pointInPlanarRing } from "../../planar-intersection/pointInPlanarRing";
import { pointOnSegment } from "../../planar-outline/pointOnSegment";
import { segmentsTouch } from "../../planar-outline/segmentsTouch";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentOutline } from "../IEnvironmentOutline";
import { describeEnvironmentId } from "../describeEnvironmentId";
import { planEnvironmentOutline } from "../planEnvironmentOutline";
import type { IBuildingRoomPlan } from "./IBuildingRoomPlan";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWall } from "./IBuildingWall";
import type { IBuildingWallUse } from "./IBuildingWallUse";

/**
 * Find the walls of a storey: cut the rooms' edges where they meet and give two
 * rooms that run along each other one wall.
 *
 * Follows `buildingWalls` of automovie `aae68a6b2c`
 * (`building-construction/buildingWalls.ts`), and looks besides for rooms that
 * cross or enclose each other.
 *
 * @param level The storey.
 * @param path Where the building states it.
 * @param building Gives the walls' thickness and finish.
 * @param report Takes the findings.
 * @returns The plan, or `null` after a finding.
 */
export function planBuildingStorey(
  level: IAutoMovieEnvironmentLevel,
  path: string,
  building: Pick<IAutoMovieEnvironmentBuilding, "wallThickness" | "finish">,
  report: (finding: IEnvironmentFinding) => void,
): IBuildingStoreyPlan | null {
  const points: IAutoMoviePlanarPoint[] = [];
  const outlines: { id: string; outline: IEnvironmentOutline; at: number[] }[] =
    [];
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    report(finding);
  };
  const names: Set<string> = new Set();
  for (const room of level.rooms) {
    const axis: string = `${path}.rooms.${room.id}`;
    const bad: string | null = names.has(room.id)
      ? `two rooms of the storey are named "${room.id}"`
      : describeEnvironmentId(room.id);
    names.add(room.id);
    if (bad !== null)
      refuse({
        kind: "parameter",
        axis,
        value: room.id,
        reason: bad,
        fix: "give each room a name of its own without a slash",
      });
    const outline: IEnvironmentOutline | null = planEnvironmentOutline(
      room.outline,
      `${axis}.outline`,
      refuse,
    );
    if (outline !== null && bad === null)
      outlines.push({ id: room.id, outline, at: outline.region.points.map(weld) });
  }
  if (level.rooms.length === 0)
    refuse({
      kind: "parameter",
      axis: `${path}.rooms`,
      value: level.rooms,
      reason: "a storey has at least one room",
      fix: "state a room",
    });
  if (refused) return null;

  const walls: Map<string, WallDraft> = new Map();
  const rooms: IBuildingRoomPlan[] = [];
  const order: Map<string, number> = new Map();
  // Each refused pair of rooms, under the one that sorts first.
  const pairs: Map<string, Set<string>> = new Map();
  for (const { id, outline, at } of outlines) {
    const { region, edges } = outline;
    const rings: IBuildingWallUse[][] = region.rings.map(
      ({ start, count }): IBuildingWallUse[] => {
        const uses: IBuildingWallUse[] = [];
        for (let step: number = 0; step < count; ++step) {
          const cuts: number[] = cutEdge(
            at[start + step]!,
            at[start + ((step + 1) % count)]!,
          );
          for (let cut: number = 1; cut < cuts.length; ++cut)
            uses.push(
              use(id, cuts[cut - 1]!, cuts[cut]!, edges[start + step]!),
            );
        }
        return uses;
      },
    );
    const outer: IAutoMoviePlanarPoint[] = region.points.slice(
      0,
      region.rings[0]!.count,
    );
    const xs: number[] = outer.map(({ x }): number => x);
    const ys: number[] = outer.map(({ y }): number => y);
    rooms.push({
      id,
      region,
      middle: {
        x: (Math.min(...xs) + Math.max(...xs)) / 2,
        y: (Math.min(...ys) + Math.max(...ys)) / 2,
      },
      rings,
    });
  }
  const plan: IBuildingStoreyPlan = { points, walls: [...walls.values()], rooms };
  if (!refused) refuseOverlaps(plan);
  return refused ? null : plan;

  /** The index of a point, one for all that lie together. */
  function weld(point: IAutoMoviePlanarPoint): number {
    const known: number = points.findIndex(
      (other: IAutoMoviePlanarPoint): boolean =>
        Math.hypot(other.x - point.x, other.y - point.y) <= ENVIRONMENT_TOUCH,
    );
    return known === -1 ? points.push(point) - 1 : known;
  }

  /** The corners of the storey along an edge, from its start to its end. */
  function cutEdge(from: number, to: number): number[] {
    const a: IAutoMoviePlanarPoint = points[from]!;
    const b: IAutoMoviePlanarPoint = points[to]!;
    const along = (at: number): number =>
      (points[at]!.x - a.x) * (b.x - a.x) + (points[at]!.y - a.y) * (b.y - a.y);
    return points
      .map((_: IAutoMoviePlanarPoint, at: number): number => at)
      .filter(
        (at: number): boolean =>
          at === from || at === to || pointOnSegment(points[at]!, a, b),
      )
      .sort((left: number, right: number): number => along(left) - along(right));
  }

  function use(
    room: string,
    from: number,
    to: number,
    edge: string,
  ): IBuildingWallUse {
    const a: IAutoMoviePlanarPoint = points[from]!;
    const b: IAutoMoviePlanarPoint = points[to]!;
    const forward: boolean = a.x === b.x ? a.y < b.y : a.x < b.x;
    const [first, second] = forward ? [from, to] : [to, from];
    const key: string = `${describe(points[first]!)}:${describe(points[second]!)}`;
    let wall: WallDraft | undefined = walls.get(key);
    if (wall === undefined) {
      wall = {
        key,
        from: first,
        to: second,
        left: null,
        right: null,
        thickness: building.wallThickness,
        finish: building.finish,
      };
      order.set(key, walls.size);
      walls.set(key, wall);
    }
    const side: "left" | "right" = forward ? "left" : "right";
    if (wall[side] !== null) overlap(wall[side], room, key);
    wall[side] = room;
    return { wall: order.get(key)!, forward, edge };
  }

  /** Refuse two rooms once, at the first wall that shows it. */
  function overlap(left: string, right: string, where: string): void {
    const [first, second]: [string, string] =
      left < right ? [left, right] : [right, left];
    const partners: Set<string> = pairs.get(first) ?? new Set();
    pairs.set(first, partners);
    if (partners.has(second)) return;
    partners.add(second);
    refuse({
      kind: "parameter",
      axis: `${path}.rooms.${right}.outline`,
      value: where,
      reason: `rooms "${left}" and "${right}" overlap at the wall ${where}`,
      fix: "keep the rooms' interiors apart",
    });
  }

  /** Walls that cross, and rooms inside a room. */
  function refuseOverlaps(plan: IBuildingStoreyPlan): void {
    for (const [at, wall] of plan.walls.entries())
      for (const other of plan.walls.slice(at + 1))
        if (
          ![other.from, other.to].some(
            (end: number): boolean => end === wall.from || end === wall.to,
          ) &&
          segmentsTouch(
            points[wall.from]!,
            points[wall.to]!,
            points[other.from]!,
            points[other.to]!,
          )
        )
          overlap(
            (wall.left ?? wall.right)!,
            (other.left ?? other.right)!,
            other.key,
          );
    for (const room of plan.rooms) {
      const own: Set<number> = new Set(
        room.rings.flat().map(({ wall }): number => wall),
      );
      const rings: IAutoMoviePlanarPoint[][] = room.region.rings.map(
        ({ start, count }): IAutoMoviePlanarPoint[] =>
          room.region.points.slice(start, start + count),
      );
      for (const other of plan.rooms)
        for (const { wall } of other === room ? [] : other.rings.flat()) {
          if (own.has(wall)) continue;
          const { from, to, key } = plan.walls[wall]!;
          const middle: IAutoMoviePlanarPoint = {
            x: (points[from]!.x + points[to]!.x) / 2,
            y: (points[from]!.y + points[to]!.y) / 2,
          };
          // Inside an odd number of rings is inside the outer one and no hole.
          const inside: boolean =
            rings.filter((ring: IAutoMoviePlanarPoint[]): boolean =>
              pointInPlanarRing(middle, ring),
            ).length %
              2 ===
            1;
          if (inside) overlap(room.id, other.id, key);
        }
    }
  }
}

/** A wall whose sides are still being found. */
type WallDraft = {
  -readonly [Key in keyof IBuildingWall]: IBuildingWall[Key];
};

function describe({ x, y }: IAutoMoviePlanarPoint): string {
  return `${x},${y}`;
}
