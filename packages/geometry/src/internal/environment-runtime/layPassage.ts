import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { pathValue } from "../path-tree/pathValue";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { slopeBetween } from "../surface-ground/slopeBetween";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IPassageLine } from "./IPassageLine";
import type { IPassageStation } from "./IPassageStation";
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

/**
 * Lay decks and flights from one landing over any number of places to another, as stated where they do not fit.
 *
 * The width and the height of the way change evenly along its middle between two neighbouring places. It turns
 * on a bend of the stated radius. Without one the borders of both legs are drawn out to where they meet, and the
 * way is level from where the inner border turns.
 *
 * @param stops Where the stated places between the ends are, `undefined` for one that is not found.
 */
export function layPassage(
  builder: IEnvironmentBuilder, id: string, body: IAutoMovieEnvironmentPassage,
  stops: readonly (IAutoMovieVector3 | undefined)[],
): void {
  const { width, finish, form, over = [] } = body;
  const headroom: number | undefined = body.headroom !== undefined && body.headroom <= 0
    ? undefined
    : body.headroom;
  const { state, anchor, qualify } = builder;
  const frame = anchor([id]);
  const from = frame.position;
  const to = anchor(body.to).position;
  if (width <= 0) throw at(["width"], "Expected positive width");
  if (headroom !== body.headroom)
    builder.report(at(["headroom"], "Expected positive headroom"));
  const ends = at(["to"], "Incompatible end heights or coincident landings");
  let { thickness }: { thickness?: number | undefined } = form;
  if (thickness !== undefined && thickness <= 0) {
    const thin = at(["form", "thickness"], "Invalid deck thickness");
    if (form.type !== "stairs") throw thin;
    builder.report(thin);
    thickness = undefined;
  }

  const stations: IPassageStation[] = [
    { index: null, position: from, width, landing: 0 },
  ];
  for (const [index, position] of stops.entries()) {
    if (!position) continue;
    if (repeats(index, position, stations.at(-1)!.position)) continue;
    const { width: own = width, landing = 0, radius } = over[index]!;
    if (own <= 0)
      builder.report(at(["over", index, "width"], "Expected positive width"));
    if (landing < 0)
      builder.report(at(["over", index, "landing"], "Expected a landing of no negative length"));
    stations.push({
      index,
      position,
      width: own > 0 ? own : width,
      landing: Math.max(0, landing),
      ...(radius === undefined ? {} : { radius }),
    });
  }
  const final: IPassageStation = stations.at(-1)!;
  if (final.index !== null && repeats(final.index, final.position, to))
    stations.pop();
  stations.push({ index: null, position: to, width, landing: 0 });

  const legs = stations.slice(1).map(({ position }, i) => {
    const start: IAutoMovieVector3 = stations[i]!.position;
    const [dx, dz]: [number, number] = [position.x - start.x, position.z - start.z];
    const run: number = hypotBinary64(dx, dz);
    // Landing difference or hypot run can overflow to Infinity.
    if (
      run <= 0 || run === Infinity || Math.abs(position.y - from.y) === Infinity
    )
      throw ends;
    return { dx, dz, run, x: dx / run, z: dz / run, own: { position: { ...start, y: from.y },
      // The frame of the passage already looks along its first leg.
      rotation: i ? environmentFrame(undefined, atan2Binary64(dx, dz) * 180 / Math.PI).rotation : frame.rotation } };
  });
  const heights: readonly number[] = stations.map(
    ({ position }) => position.y - from.y,
  );
  const climbs: boolean = heights.some((height) => height !== 0);
  if (form.type === "stairs" && !climbs) throw ends;
  // A bridge to another height slopes.
  if (form.type === "bridge" && climbs) builder.report(ends);
  const base: number = Math.min(...heights);

  let turns: readonly IWayTurn[] = stations.map((stop, i) =>
    wayTurn(
      legs[i - 1],
      legs[i],
      Math.max(...stations.slice(Math.max(0, i - 1), i + 2).map((other) => other.width)) / 2,
      stop,
      (field, reason) =>
        builder.report(
          at(["over", stop.index!, ...(field ? [field] : [])], reason),
        ),
    ),
  );
  const weld: number = placeWeldDistance([from, to]);
  const short: number = legs.findIndex(({ run }, i) => {
    const [start, end] = [turns[i]!, turns[i + 1]!];
    return run + weld < start.tangent + end.tangent || prepareWayLeg(run, start, end).climb <= 0;
  });
  if (short >= 0) {
    builder.report(
      at(
        [
          "over",
          ...[stations[short]!, stations[short + 1]!].flatMap(({ index }) => index ?? []).slice(0, 1),
        ],
        `${legs[short]!.run} m of way leave no room between its landings and bends, so the way has none`,
      ),
    );
    turns = turns.map(() => wayTurn(undefined, undefined, 0, {}, () => {}));
  }

  const owner: string = qualify([id]);
  const { direction = "both" } = body;
  const patches: IEnvironmentState.IPatch[] = [];
  const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
  const portals = [portal("from"), portal("to")] as const;
  let steps: number = 0;
  for (const [i, { run }] of legs.entries()) {
    const leg = prepareWayLeg(run, turns[i]!, turns[i + 1]!);
    const [low, high]: [number, number] = [heights[i]!, heights[i + 1]!];
    const rise: number = high - low;
    const climbing: boolean = form.type === "stairs" && rise !== 0;
    if (!climbing) {
      const slope: number = Math.abs(rise) / leg.climb;
      if (
        form.type === "ramp" &&
        form.maximumSlope !== undefined &&
        (form.maximumSlope <= 0 ||
          slope > form.maximumSlope)
      )
        builder.report(at(["form", "maximumSlope"], `Slope ${slope} exceeds the permitted grade`));
    }
    const names = {
      start: `landing${i}-out`,
      climb: legs.length > 1 ? `deck${i + 1}` : "deck",
      end: `landing${i + 1}-in`,
    };
    for (
      const { part, index, count, near, far, tread } of
      leg.pieces({ near: stations[i]!.width / 2, far: stations[i + 1]!.width / 2, low, high,
        steps: climbing ? flight(low, high, leg.climb) : null })
    )
      piece(i, tread ? `step${++steps}` : names[part] + (count > 1 ? "-" + index : ""), near, far, tread);
  }
  builder.space(owner, [id], patches);
  routeLink(state, owner, portals[0], portals[1], sections, direction);

  /** Whether a stated place lies over or under its neighbour, where it leads nowhere and is passed over. */
  function repeats(
    index: number,
    place: IAutoMovieVector3,
    other: IAutoMovieVector3,
  ): boolean {
    const same: boolean = place.x === other.x && place.z === other.z;
    if (same)
      builder.report(at(["over", index], "Expected a place apart from its neighbours"));
    return same;
  }

  /** The heights at which the steps of one flight begin and end, on the way from one height to another. */
  function flight(low: number, high: number, run: number): readonly number[] {
    if (form.type !== "stairs") return [low, high];
    const rise: number = Math.abs(high - low);
    const { count: asked, minimumCount = 1, maximumCount } = form.steps;
    const range = maximumCount !== undefined && asked !== undefined &&
      (asked < minimumCount || asked > maximumCount || !Number.isInteger(asked))
      ? { kind: "range" as const, minimum: minimumCount, maximum: maximumCount, unit: "", whole: true } : undefined;
    const count: number = stepCount(rise, form.steps, run, (reason) =>
      builder.report(
        new EnvironmentFault(
          [
            "entries",
            id,
            "content",
            "form",
            "steps",
            form.steps.rises ? "rises" : "count",
          ],
          reason,
          range,
        ),
      ),
    );
    const heights: readonly number[] = stepHeights(rise, form.steps, count);
    // The way down meets the same steps from the highest one.
    return high > low
      ? heights.map((height, k) => k === count ? high : low + height)
      : heights.map((_, k) => k ? high + heights[count - k]! : low);
  }

  /** Lay the way between two lines across a leg. `tread` holds the heights before and behind a step. */
  function piece(
    leg: number,
    name: string,
    near: IPassageLine,
    far: IPassageLine,
    tread?: readonly [number, number],
  ): void {
    const { own, dx, dz } = legs[leg]!;
    const world = preparePoint(own);
    const key: string = qualify([id, name]);
    const under = (y: number): number => thickness === undefined
      ? base
      : y - thickness;
    const bottom: number = Math.min(under(near.y), under(far.y));
    // The inner borders of a turn meet in one corner.
    const corners: readonly IAutoMovieVector3[] = [
      { ...near.left, y: near.y }, { ...near.right, y: near.y }, { ...far.right, y: far.y }, { ...far.left, y: far.y },
    ].filter((corner, k, all) => all.findIndex(({ x, z }) => x === corner.x && z === corner.z) === k);
    const level: boolean = near.y === far.y;
    // A landing of a flight at its lowest height lies on the ground.
    if (!level || near.y > bottom) {
      const { scene, shapes } = level && near.left.z === near.right.z && far.left.z === far.right.z &&
        near.left.x === far.left.x && near.right.x === far.right.x
        ? environmentMass(key, {
            type: "mass",
            finish,
            height: near.y - bottom,
            outline: {
              type: "rectangle",
              x: near.left.x,
              z: near.left.z,
              width: near.right.x - near.left.x,
              depth: far.left.z - near.left.z,
            },
          })
        : environmentSlab(
            key,
            finish,
            corners.map(({ x, y, z }) => ({
              x,
              z,
              low: under(y) - bottom,
              high: y - bottom,
            })),
          );
      builder.built(
        [id, name],
        { position: world({ x: 0, y: bottom, z: 0 }), rotation: own.rotation },
        scene,
        shapes,
        finish.material,
      );
    }
    const [a, b] = [near, far].map((
      { left, right },
    ): IAutoMovieEnvironmentPlanPoint =>
      ({ x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 })) as [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint];
    const patch = environmentPatch(
      owner,
      owner,
      {
        id: name,
        kind: level ? "floor" : "ramp",
        height: slopeBetween({ ...a, y: near.y }, { ...b, y: far.y }),
        polygon: [...corners],
        ...(finish.material ? { material: finish.material } : {}),
      },
      own,
      true,
    );
    const onward: IAutoMovieEnvironmentPlanPoint | null = direction === "both"
      ? null
      : direction === "from-to"
        ? { x: dx, z: dz }
        : { x: -dx, z: -dz };
    patches.push({
      ...patch,
      // Down to a level base a slope is less deep at its lower end, and its solid has the rest.
      depth: Math.max(0, Math.min(near.y - under(near.y), far.y - under(far.y))),
      ...(headroom === undefined ? {} : { headroom }),
      ...(onward ? { onward } : {}),
    });
    const [first, last] = [
      world({ ...a, y: tread ? tread[0] : near.y }),
      world({ ...b, y: tread ? tread[1] : far.y }),
    ];
    sections.push({
      kind: tread ? "tread" : level ? "level" : "grade",
      width: 2 * Math.min(near.half, far.half),
      height: headroom ?? null,
      availableStart: null,
      spaceId: owner,
      surfaceId: patch.support.surfaceId,
      points: tread
        ? [first, world({ ...(tread[1] > tread[0] ? a : b), y: near.y }), last]
        : [first, last],
    });
  }

  function portal(
    side: "from" | "to",
  ): IAutoMovieEnvironmentRouteGraph.IPortal {
    const path = body[side];
    const land: IAutoMovieRigidTransform = anchor(path);
    const key: string = qualify(path);
    // What opens and stays in its place is an opening.
    const opens: boolean = pathValue(state.fixtures, path)?.stops === null;
    const check = body.fit ? body.fit.includes(side) : opens;
    const { dx, dz, run, own } = side === "from" ? legs[0]! : legs.at(-1)!;
    if (check) builder.attempt(["entries", id, "content", side], () => {
      if (!opens) throw at([side], "Expected a passage opening");
      const across = rotateVector(land.rotation, { x: 1, y: 0, z: 0 });
      const deviation: number = Math.abs(dx * across.x + dz * across.z);
      if (deviation > placeWeldDistance([from, to]))
        builder.report(at([side], `${asinBinary64(Math.min(1, deviation / run)) * 180 / Math.PI} degrees off square`));
      const left = anchor([...path, "clear", "left"]).position;
      const right = anchor([...path, "clear", "right"]).position;
      const head = anchor([...path, "clear", "head"]).position;
      const span: number = hypotBinary64(right.x - left.x, right.z - left.z);
      if (span + placeWeldDistance([left, right]) < width)
        builder.report(at(["width"], "Passage exceeds the " + side + " opening width"));
      if (head.y - land.position.y < (headroom ?? 0))
        builder.report(at(["headroom"], "Passage exceeds the " + side + " opening height"));
    });
    return {
      id: owner + "/" + side,
      spaceId: builder.landings.get(key) ?? owner,
      kind: "landing",
      frame: { position: land.position, rotation: own.rotation },
      width,
      height: headroom ?? null,
    };
  }

  function at(path: (string | number)[], message: string): EnvironmentFault {
    return new EnvironmentFault(["entries", id, "content", ...path], message);
  }
}
