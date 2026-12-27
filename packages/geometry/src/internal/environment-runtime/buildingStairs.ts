import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
  IAutoMovieSpaceLayer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { placeInRing } from "../planar-outline/placeInRing";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import {
  prepareCompose,
  preparePoint,
} from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IPassageLine } from "./IPassageLine";
import type { IWayTurn } from "./IWayTurn";
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentSlab } from "./environmentSlab";
import { prepareWayLeg } from "./prepareWayLeg";
import { routeLink } from "./routeLink";
import { stepCount } from "./stepCount";
import { stepHeights } from "./stepHeights";
import { wayTurn } from "./wayTurn";

// Pascal Editor d1a23f1d packages/core/src/systems/stair/stair-sizing.ts:23-33,
// stair-sizing.test.ts:98-117. Use the author's riser and going limits.
/**
 * @reference [Pascal Editor](https://github.com/pascalorg/editor): the sizing of a
 * stair
 */
export function buildingStairs(
  builder: IEnvironmentBuilder, entry: string, body: IAutoMovieEnvironmentBuilding, frame: IAutoMovieRigidTransform,
  storeys: readonly { readonly level: IAutoMovieEnvironmentLevel; readonly y: number }[], layer: IAutoMovieSpaceLayer,
) {
  type Path = IAutoMovieEnvironmentAnchor["path"];
  type V = IAutoMovieVector3;
  type P = IAutoMovieEnvironmentPlanPoint;
  const END: IWayTurn = wayTurn(undefined, undefined, 0, {}, () => {});
  const world = prepareCompose(frame);
  /** Whether the treads look up, as they do unless the building lies over. */
  const bears: boolean = rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }).y >
    0;
  const { qualify, publish, report, state } = builder;
  const seen = new Set<string>();
  const place = (id: string): string[] => [
    "entries",
    entry,
    "content",
    "stairs",
    id,
  ];
  return (body.stairs ?? []).flatMap(
    (stair) => builder.attempt(place(stair.id), () => [rising(stair)]) ?? [],
  );

  function rising(
    stair: NonNullable<IAutoMovieEnvironmentBuilding["stairs"]>[number],
  ) {
    const { id, width, steps, run } = stair;
    const field = place(id);
    const tell = (reason: string): void => report(
      new EnvironmentFault(field, reason),
    );
    if (seen.has(id)) throw new RangeError("Duplicate stair");
    seen.add(id);
    const index: number = storeys.findIndex(
      ({ level }) => level.id === stair.from.level,
    );
    const lower = storeys[index]?.level;
    const upper = storeys[index + 1]?.level;
    if (!lower?.rooms.some((r) => r.id === stair.from.room) || !upper || upper.id !== stair.to.level ||
      !upper.rooms.some((r) => r.id === stair.to.room) || !(width > 0))
      throw new RangeError("A stair needs clear landings on neighbouring storeys");
    let { headroom } = stair;
    if (headroom !== undefined && (headroom <= 0 || headroom > upper.height)) {
      tell(`A headroom of ${headroom} m does not stand on the landing`);
      headroom = headroom <= 0 ? undefined : upper.height;
    }
    let { thickness } = stair;
    if (thickness !== undefined && thickness <= 0) {
      tell(
        "Expected a thickness above 0 m, so the flight is solid down to its floor",
      );
      thickness = undefined;
    }
    const y: number = storeys[index]!.y;
    const rise: number = storeys[index + 1]!.y - y;
    // The count alone sizes the run here, and the one below tells of it.
    const way = run.type === "going"
      ? [{ from: run.from, angle: run.heading, run: run.going * stepCount(rise, steps, undefined, () => {}) }]
          .map((leg) => ({ ...leg, leg: prepareWayLeg(leg.run, END, END) }))
      : waysOf(run.from, run.over ?? [], run.to);
    const length: number = way.reduce((sum, { leg }) => sum + leg.climb, 0);
    const count: number = stepCount(rise, steps, length, tell);
    const heights: readonly number[] = stepHeights(rise, steps, count);
    const legs = way.map(({ from: start, angle, leg }, i) => {
      const local = environmentFrame({ ...start, y }, angle);
      const base = world(local);
      const [low, high] = [climbed(i), climbed(i + 1)];
      return { base, point: preparePoint(base), plan: preparePoint(local),
        pieces: leg.pieces({ near: width / 2, far: width / 2, low: heights[low]!, high: heights[high]!,
          steps: high > low ? heights.slice(low, high + 1) : null }).map((
            piece,
          ) => ({ ...piece, tread: piece.tread ? low + piece.index : null,
          /** Steps up to its top. */
          done: piece.tread ? low + piece.index : piece.part === "start" ? low : high })) };
    });
    const [{ base }, head] = [legs[0]!, legs.at(-1)!];
    const key: Path = [entry, "stairs", id];
    const owner = qualify(key);
    const from: string = stair.from.level + "/" + stair.from.room;
    const to: string = stair.to.level + "/" + stair.to.room;
    const ends = (["from", "to"] as const).map(
      (side): IAutoMovieEnvironmentRouteGraph.IPortal => {
        const position = side === "from"
          ? base.position
          : head.point({ x: 0, y: rise, z: way.at(-1)!.run });
        const target = stair[side];
        const spaceId = qualify([entry, target.level, target.room]);
        publish([...key, side], { position, rotation: frame.rotation });
        builder.landings.set(owner + "/" + side, spaceId);
        return {
          id: owner + "/" + side,
          spaceId,
          kind: "stair",
          frame: {
            position,
            rotation: (side === "from" ? base : head.base).rotation,
          },
          width,
          height: side === "from" ? lower.height : upper.height,
        };
      },
    );
    const full: V[] = footprint(0);
    let first: number = 0;
    if (headroom !== undefined)
      while (
        first + 1 < count &&
        heights[first + 1]! + headroom <= lower.height
      )
        ++first;
    return {
      id: "stairs/" + id,
      from,
      to,
      spaces: { from: ends[0]!.spaceId, to: ends[1]!.spaceId },
      full,
      cut: first ? footprint(first) : full,
      emit,
    };

    /** Steps below one place of the way. Those of the whole flight share out over its legs by their length. */
    function climbed(index: number): number {
      const before: number = way.slice(0, index).reduce(
        (sum, { leg }) => sum + leg.climb,
        0,
      );
      return index === way.length ? count : Math.round(count * before / length);
    }

    /** What the flight covers on the plan from one of its steps on, along the clock from above. */
    function footprint(start: number): V[] {
      const rows = legs.flatMap(({ plan, pieces }) => pieces.filter((
        { done },
      ) => done > start || !start)
        .map(({ near, far }) => corners(near, far, 0).map(plan)));
      if (legs.length === 1) {
        const [[left, right], [, , end, last]] = [rows[0]!, rows.at(-1)!];
        return [left!, right!, end!, last!];
      }
      const joined = combinePlanarRegions(
        rows.map((ring) => ({
          outer: apart(ring).map(({ x, z }) => ({ x, y: z })),
        })),
        [],
        "union",
      );
      if (joined.success)
        return joined.value[0]!.outer.map((p) => ({ x: p.x, y, z: p.y }));
      tell(
        "The outline of the flight has no width at one place, so the slab is cut by its extent: " + joined.errors[0]!.reason,
      );
      const [xs, zs] = (["x", "z"] as const).map((axis) =>
        rows.flat().map((p) => p[axis]),
      ) as [number[], number[]];
      const [x0, x1, z0, z1] = [
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...zs),
        Math.max(...zs),
      ];
      return [
        { x: x0, y, z: z0 },
        { x: x1, y, z: z0 },
        { x: x1, y, z: z1 },
        { x: x0, y, z: z1 },
      ];
    }

    /** The legs of a flight over some places, as `layPassage` lays a way. */
    function waysOf(
      from: P,
      over: readonly (P & { radius?: number; landing?: number })[],
      to: P,
    ) {
      const stops = [{ ...from, index: -1 }, ...over.map((stop, index) => ({ ...stop, index }))]
        .filter((stop, i, all) => {
          const next: P = all[i + 1] ?? to;
          const same: boolean = stop.x === next.x && stop.z === next.z;
          if (same)
            tell("Expected each place of the flight apart from the next");
          return !same;
        });
      if (!stops.length) throw new RangeError("A stair needs two places apart");
      const places = [...stops, { ...to, index: -1 }];
      const rows = stops.map((start, i) => {
        const end: P = places[i + 1]!;
        const [dx, dz]: [number, number] = [end.x - start.x, end.z - start.z];
        const run: number = hypotBinary64(dx, dz);
        return {
          from: { x: start.x, z: start.z },
          angle: atan2Binary64(dx, dz) * 180 / Math.PI,
          run,
          x: dx / run,
          z: dz / run,
        };
      });
      const turns = places.map((stop, i) =>
        wayTurn(
          rows[i - 1],
          rows[i],
          width / 2,
          i && i < rows.length ? stop : {},
          (_, reason) => tell(reason),
        ),
      );
      const lay = (used: readonly IWayTurn[]) => rows.map((row, i) => ({
        ...row,
        leg: prepareWayLeg(row.run, used[i]!, used[i + 1]!),
      }));
      const laid = lay(turns);
      const weld: number = placeWeldDistance(
        places.map(({ x, z }) => ({ x, y: 0, z })),
      );
      if (
        laid.every(({ run, leg }, i) => leg.climb > 0 && run + weld >= turns[i]!.tangent + turns[i + 1]!.tangent)
      )
        return laid;
      tell(
        "The flight has no room between its landings and bends, so it has none",
      );
      return lay(places.map(() => END));
    }

    function emit(): void {
      const rows: IEnvironmentState.IPatch[] = [];
      const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
      const elements: string[] = [];
      const finish = body.floor ?? body.finish;
      const bottom = (y: number): number => thickness === undefined
        ? 0
        : Math.max(0, y - thickness);
      const parts = legs.flatMap(({ base, plan, point, pieces }) => pieces.map((
        { near, far, tread, done },
      ) =>
        ({ base, point, near, far, tread, done, y: near.y, ring: apart(corners(near, far, 0)).map(plan).map((
          { x, z },
        ) => ({ x, y: z })) })));
      const middle = (ring: readonly IAutoMovieVector2[]): IAutoMovieVector2 => ({
        x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length,
        y: ring.reduce((sum, p) => sum + p.y, 0) / ring.length,
      });
      let landings: number = 0;
      let buried: boolean = false;
      for (const { base, point, near, far, tread, done, y, ring } of parts) {
        const name: string = tread === null
          ? "landing" + ++landings
          : "step" + tread;
        const path: Path = [...key, name];
        const polygon: V[] = apart(corners(near, far, y));
        const low: number = bottom(y);
        // A landing at the foot lies on the floor.
        if (y > low) {
          const { scene, shapes } = polygon.length === 4 && near.left.z === near.right.z && far.left.z === far.right.z &&
            near.left.x === far.left.x && !low
            ? environmentMass(qualify(path), { type: "mass", finish, height: y,
                outline: { type: "rectangle", x: near.left.x, z: near.left.z, width, depth: far.left.z - near.left.z } })
            : environmentSlab(qualify(path), finish, polygon.map(({ x, z }) => ({ x, z, low, high: y })));
          builder.built(path, base, scene, shapes, finish.material);
          const element = path.slice(1).join("/");
          elements.push(element);
          layer.elements.push({
            id: element,
            kind: tread === null ? "landing" : "tread",
            space: from,
          });
        }
        const patch = bears
          ? environmentPatch(
              owner,
              owner,
              {
                id: name,
                kind: "floor",
                height: { kind: "constant", value: y },
                material: finish.material,
                polygon,
              },
              base,
              true,
            )
          : null;
        // A flight that winds over itself is its own ceiling.
        let height: number = (done <= first ? lower!.height : rise + upper!.height) -
          y;
        if (legs.length > 1) for (const other of parts) {
          if (
            other.y <= y ||
            !(placeInRing(middle(ring), other.ring) > 0 ||
            placeInRing(middle(other.ring), ring) > 0)
          )
            continue;
          const clear: number = bottom(other.y) - y;
          if (clear > 0) height = Math.min(height, clear);
          else buried = true;
        }
        if (patch) rows.push({ ...patch, headroom: height, depth: y - low });
        const [a, b] = [near, far].map(({ left, right }) => ({
          x: (left.x + right.x) / 2,
          z: (left.z + right.z) / 2,
        })) as [P, P];
        const [start, end] = [point({ ...a, y }), point({ ...b, y })];
        sections.push({
          kind: tread !== null ? "tread" : start.y === end.y ? "level" : "grade",
          width,
          height,
          surfaceId: patch?.support.surfaceId ?? null,
          spaceId: owner,
          availableStart: null,
          points: tread === null
            ? [start, end]
            : [point({ ...a, y: heights[tread - 1]! }), start, end],
        });
      }
      if (buried)
        tell("The flight stands on its own lower steps. State a thickness that leaves room below it.");
      builder.space(owner, key, rows);
      routeLink(state, owner, ends[0]!, ends[1]!, sections);
      layer.connectors.push({
        id: "stairs/" + id,
        kind: "stair",
        spaces: [from, to],
        elements,
      });
    }
  }

  /** The inner borders of a corner meet in one point. */
  function apart(ring: readonly V[]): V[] {
    return ring.filter(
      (p, i) => ring.findIndex((q) => p.x === q.x && p.z === q.z) === i,
    );
  }

  function corners(
    { left, right }: IPassageLine,
    far: IPassageLine,
    y: number,
  ): V[] {
    return [
      { ...left, y },
      { ...right, y },
      { ...far.right, y },
      { ...far.left, y },
    ];
  }
}
