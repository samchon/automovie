import type {
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieHeightRule,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { pathValue } from "../path-tree/pathValue";
import { prepareCompose, prepareLocalPoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import { planeHeight } from "../surface-ground/planeHeight";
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
import { routeSites } from "./routeSites";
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
  const { state, anchor, qualify, layerFrame } = builder;
  const local = layerFrame ? prepareLocalPoint(layerFrame) : (p: IAutoMovieVector3) => p;
  const toWorld = layerFrame ? preparePoint(layerFrame) : (p: IAutoMovieVector3) => p;
  const place = layerFrame ? prepareCompose(layerFrame) : (f: IAutoMovieRigidTransform) => f;
  const frame = anchor([id]);
  const from = local(frame.position);
  const to = local(anchor(body.to).position);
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
  for (const [index, point] of stops.entries()) {
    if (!point) continue;
    const position = local(point);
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
    const own = i === 0 ? frame : place(environmentFrame(
      { ...start, y: from.y }, atan2Binary64(dx, dz) * 180 / Math.PI,
    ));
    return { dx, dz, run, x: dx / run, z: dz / run, own };
  });
  // Undoing the layer rotation can leave a rounding residual between coplanar anchors.
  const tolerance: number = layerFrame ? placeWeldDistance(stations.map(({ position }) => position)) : 0;
  const heights: readonly number[] = stations.map(
    ({ position }) => Math.abs(position.y - from.y) <= tolerance ? 0 : position.y - from.y,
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
  const fixtures: Partial<Record<"from" | "to", string>> = {};
  const departure = portal("from");
  const arrival = portal("to");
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
  if (body.support === "holds" && stations.length !== over.length + 2) return;
  if (!departure || !arrival) return;
  // Keep the authored deck. Only its terminal sections pass through the openings.
  // A single section must clear both ends, including on the reverse trip.
  fitSection(0, departure);
  fitSection(sections.length - 1, arrival);
  // Each directed arc identifies the moving fixture encountered first.
  // Both terminal sections still constrain that trip.
  const forward: string | null = fixtures.from ?? fixtures.to ?? null;
  const backward: string | null = fixtures.to ?? fixtures.from ?? null;
  if (direction === "both" && forward !== backward) {
    routeLink(state, owner, departure, arrival, sections, "from-to", forward);
    routeLink(state, owner, departure, arrival, sections, "to-from", backward);
  } else routeLink(state, owner, departure, arrival, sections, direction, direction === "to-from" ? backward : forward);

  function fitSection(index: number, end: IAutoMovieEnvironmentRouteGraph.IPortal): void {
    const section = sections[index]!;
    const width: number = Math.min(section.width, end.width);
    const height: number | null = end.height === null ? section.height
      : Math.min(section.height ?? end.height, end.height);
    if (width !== section.width || height !== section.height)
      sections[index] = { ...section, width, height };
  }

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
    const under = (y: number): number => thickness === undefined
      ? base
      : y - thickness;
    const bottom: number = Math.min(under(near.y), under(far.y));
    // The inner borders of a turn meet in one corner.
    const corners: readonly IAutoMovieVector3[] = [
      { ...near.left, y: near.y }, { ...near.right, y: near.y }, { ...far.right, y: far.y }, { ...far.left, y: far.y },
    ].filter((corner, k, all) => all.findIndex(({ x, z }) => x === corner.x && z === corner.z) === k);
    const level: boolean = near.y === far.y;
    const [a, b] = [near, far].map((
      { left, right },
    ): IAutoMovieEnvironmentPlanPoint =>
      ({ x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 })) as [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint];
    const start = { ...a, y: tread ? tread[0] : near.y };
    const end = { ...b, y: tread ? tread[1] : far.y };
    // Two level cross sections that turn while rising cannot lie on one plane.
    // Split the support, solid and centreline on the same diagonal.
    if (!level && (near.left.z !== near.right.z || far.left.z !== far.right.z)) {
      const [p, q, r, s] = corners as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      const seam = { x: (p.x + r.x) / 2, y: (p.y + r.y) / 2, z: (p.z + r.z) / 2 };
      facet(name, [p, q, r], start, seam, plane(p, q, r));
      facet(name + "-out", [p, r, s], seam, end, plane(r, s, p));
    } else facet(name, corners, start, end, slopeBetween({ ...a, y: near.y }, { ...b, y: far.y }));

    function facet(
      name: string, corners: readonly IAutoMovieVector3[], start: IAutoMovieVector3, end: IAutoMovieVector3,
      height: IAutoMovieHeightRule.IPlane,
    ): void {
      const key: string = qualify([id, name]);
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
      const patch = environmentPatch(
        owner,
        owner,
        {
          id: name,
          kind: level ? "floor" : "ramp",
          height,
          polygon: [...corners],
          ...(finish.material ? { material: finish.material } : {}),
        },
        own,
        true,
        false,
        undefined,
        layerFrame,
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
      if (body.support === "holds") {
        // Tessellation and intermediate treads cannot shorten a reach between authored holds.
        if (sections.length === leg) {
          const start = stations[leg]!;
          const end = stations[leg + 1]!;
          const sites = routeSites(
            start.index === null ? body.from : over[start.index]!.at,
            end.index === null ? body.to : over[end.index]!.at,
          );
          sections.push({
            kind: heights[leg] === heights[leg + 1] ? "level" : "grade",
            support: body.support, width: Math.min(start.width, end.width),
            spaceId: owner, surfaceId: null, height: headroom ?? null, availableStart: null,
            points: [toWorld(start.position), toWorld(end.position)],
            ...(sites.length > 0 && { sites }),
          });
        }
        return;
      }
      const [first, last] = [
        world(start),
        world(end),
      ];
      sections.push({
        kind: tread ? "tread" : level ? "level" : "grade",
        ...(body.support !== undefined && { support: body.support }),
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
  }

  /** The gradient is normal to the horizontal edge from p to q. */
  function plane(p: IAutoMovieVector3, q: IAutoMovieVector3, r: IAutoMovieVector3): IAutoMovieHeightRule.IPlane {
    const x: number = p.z - q.z;
    const z: number = q.x - p.x;
    const scale: number = (r.y - p.y) / ((r.x - p.x) * x + (r.z - p.z) * z);
    const slopeX: number = x * scale;
    const slopeZ: number = z * scale;
    return { kind: "plane", slopeX, slopeZ, originHeight: planeHeight(p.y, -slopeX, -slopeZ, p.x, p.z) };
  }

  function portal(
    side: "from" | "to",
  ): IAutoMovieEnvironmentRouteGraph.IPortal | undefined {
    const path = body[side];
    const land: IAutoMovieRigidTransform = anchor(path);
    const key: string = qualify(path);
    // What opens and stays in its place is an opening.
    const fixture = pathValue(state.fixtures, path);
    const check: boolean = body.fit ? body.fit.includes(side) : fixture?.stops === null;
    const { dx, dz, run, own } = side === "from" ? legs[0]! : legs.at(-1)!;
    const landing: string | undefined = builder.landings.get(key);
    const clear = check ? builder.attempt(["entries", id, "content", side], () => {
      if (fixture?.stops !== null) throw at([side], "Expected a passage opening");
      const opening = layerFrame ? prepareRelative(layerFrame)(land) : land;
      const across = rotateVector(opening.rotation, { x: 1, y: 0, z: 0 });
      const deviation: number = Math.abs(dx * across.x + dz * across.z);
      if (deviation > placeWeldDistance([from, to]))
        builder.report(at([side], `${asinBinary64(Math.min(1, deviation / run)) * 180 / Math.PI} degrees off square`));
      const left = local(anchor([...path, "clear", "left"]).position);
      const right = local(anchor([...path, "clear", "right"]).position);
      const head = local(anchor([...path, "clear", "head"]).position);
      // The deck centre stays on the anchor even when the aperture is offset.
      const distance = (point: IAutoMovieVector3): number =>
        (point.x - opening.position.x) * across.x + (point.z - opening.position.z) * across.z;
      const span: number = 2 * Math.max(0, Math.min(-distance(left), distance(right)));
      const height: number = head.y - opening.position.y;
      if (span + placeWeldDistance([left, right]) < width)
        builder.report(at(["width"], "Passage exceeds the " + side + " opening width"));
      if (height < (headroom ?? 0))
        builder.report(at(["headroom"], "Passage exceeds the " + side + " opening height"));
      if (fixture.jointIds.length) fixtures[side] = fixture.id;
      return {
        width: Math.min(width, span, fixture.passageWidth ?? span),
        height: Math.min(headroom ?? height, height),
      };
    }) : { width, height: headroom ?? null };
    if (!clear || (clear.height !== null && clear.height <= 0)) return undefined;
    return {
      id: owner + "/" + side,
      spaceId: landing ?? (!check && (body.support ?? "floor") === "floor" ? owner : key),
      kind: "landing",
      frame: { position: land.position, rotation: own.rotation },
      ...clear,
    };
  }

  function at(path: (string | number)[], message: string): EnvironmentFault {
    return new EnvironmentFault(["entries", id, "content", ...path], message);
  }
}
