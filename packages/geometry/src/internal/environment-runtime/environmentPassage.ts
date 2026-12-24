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
import { environmentFrame } from "./environmentFrame";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentSlab } from "./environmentSlab";
import { routeLink } from "./routeLink";
import { stepCount } from "./stepCount";

/**
 * Lay decks and flights from one landing over any number of places to another, as stated where they do not fit.
 *
 * The way is straight between two neighbouring places, and its width and height change evenly along it. At a
 * turn the borders of both legs are drawn out to where they meet, and the way is level from where the inner
 * border turns.
 *
 * @param stops Where the stated places between the ends are, `undefined` for one that is not found.
 */
export function environmentPassage(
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
  const thickness: number | undefined = form.type === "stairs"
    ? undefined
    : form.thickness;
  if (thickness !== undefined && thickness <= 0)
    throw at(["form", "thickness"], "Invalid deck thickness");

  const stations: IPassageStation[] = [
    { index: null, position: from, width, landing: 0 },
  ];
  for (const [index, position] of stops.entries()) {
    if (!position) continue;
    if (repeats(index, position, stations.at(-1)!.position)) continue;
    const { width: own = width, landing = 0 } = over[index]!;
    if (own <= 0)
      builder.report(at(["over", index, "width"], "Expected positive width"));
    if (landing < 0)
      builder.report(at(["over", index, "landing"], "Expected a landing of no negative length"));
    stations.push({
      index,
      position,
      width: own > 0 ? own : width,
      landing: Math.max(0, landing),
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

  // Clipper2 4be46556 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270: borders drawn out to their meeting.
  let turns: readonly { readonly skew: number; readonly trim: number }[] = stations.map((
    { index, landing, width: wide },
    i,
  ) => {
    const [before, after] = [legs[i - 1], legs[i]];
    if (!before || !after) return { skew: 0, trim: 0 };
    const opening: number = 1 + before.x * after.x + before.z * after.z;
    if (opening <= 0)
      builder.report(at(["over", index!], "The way turns back on itself. State a second place beside this one."));
    const skew: number = opening > 0 ? wide / 2 * (before.z * after.x - before.x * after.z) / opening : 0;
    return { skew, trim: Math.max(Math.abs(skew), landing / 2) };
  });
  const short: number = legs.findIndex(
    ({ run }, i) => run <= turns[i]!.trim + turns[i + 1]!.trim,
  );
  if (short >= 0) {
    builder.report(
      at(
        [
          "over",
          ...[stations[short]!, stations[short + 1]!].flatMap(({ index }) => index ?? []).slice(0, 1),
        ],
        `${legs[short]!.run} m of way leave no room between its landings, so the way has none`,
      ),
    );
    turns = turns.map(() => ({ skew: 0, trim: 0 }));
  }

  const owner: string = qualify([id]);
  const { direction = "both" } = body;
  const patches: IEnvironmentState.IPatch[] = [];
  const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
  const portals = [portal("from"), portal("to")] as const;
  let steps: number = 0;
  for (const [i, { run }] of legs.entries()) {
    const [start, end] = [turns[i]!, turns[i + 1]!];
    const [first, last]: [number, number] = [start.trim, run - end.trim];
    const [low, high]: [number, number] = [heights[i]!, heights[i + 1]!];
    const [near, far]: [number, number] = [
      stations[i]!.width / 2,
      stations[i + 1]!.width / 2,
    ];
    /** The line behind so many of equal pieces of the leg. */
    const line = (done: number, count: number, y: number): IPassageLine => {
      const z: number = done === count
        ? last
        : first + (last - first) * done / count;
      return {
        left: z,
        right: z,
        half: done === count ? far : near + (far - near) * done / count,
        y,
      };
    };
    if (start.trim)
      piece(i, `landing${i}-out`, { left: -start.skew, right: start.skew, half: near, y: low }, line(0, 1, low));
    const rise: number = high - low;
    if (form.type === "stairs" && rise) {
      const count: number = flight(Math.abs(rise), last - first);
      for (let k: number = 0; k < count; ++k) {
        const [a, b]: [number, number] = [
          low + rise * k / count,
          k + 1 === count ? high : low + rise * (k + 1) / count,
        ];
        const y: number = Math.max(a, b);
        piece(i, `step${++steps}`, line(k, count, y), line(k + 1, count, y), [
          a,
          b,
        ]);
      }
    } else {
      const slope: number = Math.abs(rise) / (last - first);
      if (
        form.type === "ramp" &&
        form.maximumSlope !== undefined &&
        (form.maximumSlope <= 0 ||
        slope > form.maximumSlope)
      )
        builder.report(at(["form", "maximumSlope"], `Slope ${slope} exceeds the permitted grade`));
      piece(
        i,
        legs.length > 1 ? `deck${i + 1}` : "deck",
        line(0, 1, low),
        line(1, 1, high),
      );
    }
    if (end.trim)
      piece(i, `landing${i + 1}-in`, line(1, 1, high), { left: run + end.skew, right: run - end.skew, half: far, y: high });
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

  /** Count the steps of one flight. */
  function flight(rise: number, run: number): number {
    if (form.type !== "stairs") return 1;
    const { count: asked, minimumCount = 1, maximumCount } = form.steps;
    const range = maximumCount !== undefined && asked !== undefined &&
      (asked < minimumCount || asked > maximumCount || !Number.isInteger(asked))
      ? { kind: "range" as const, minimum: minimumCount, maximum: maximumCount, unit: "", whole: true } : undefined;
    return stepCount(rise, form.steps, run, (reason) =>
      builder.report(
        new EnvironmentFault(
          ["entries", id, "content", "form", "steps", "count"],
          reason,
          range,
        ),
      ),
    );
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
      { x: -near.half, y: near.y, z: near.left }, { x: near.half, y: near.y, z: near.right },
      { x: far.half, y: far.y, z: far.right }, { x: -far.half, y: far.y, z: far.left },
    ].filter((corner, k, all) => all.findIndex(({ x, z }) => x === corner.x && z === corner.z) === k);
    const level: boolean = near.y === far.y;
    // A landing of a flight at its lowest height lies on the ground.
    if (!level || near.y > bottom) {
      const { scene, shapes } = level && near.half === far.half && near.left === near.right && far.left === far.right
        ? environmentMass(key, {
            type: "mass",
            finish,
            height: near.y - bottom,
            outline: {
              type: "rectangle",
              x: -near.half,
              z: near.left,
              width: 2 * near.half,
              depth: far.left - near.left,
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
    const [a, b]: [number, number] = [
      (near.left + near.right) / 2,
      (far.left + far.right) / 2,
    ];
    const patch = environmentPatch(
      owner,
      owner,
      {
        id: name,
        kind: level ? "floor" : "ramp",
        height: slopeBetween(
          { x: 0, y: near.y, z: a },
          { x: 0, y: far.y, z: b },
        ),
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
      ...(headroom === undefined ? {} : { headroom }),
      ...(onward ? { onward } : {}),
    });
    const [first, last] = [
      world({ x: 0, y: tread ? tread[0] : near.y, z: a }),
      world({ x: 0, y: tread ? tread[1] : far.y, z: b }),
    ];
    sections.push({
      kind: tread ? "tread" : level ? "level" : "grade",
      width: 2 * Math.min(near.half, far.half),
      height: headroom ?? null,
      availableStart: null,
      spaceId: owner,
      surfaceId: patch.support.surfaceId,
      points: tread
        ? [
            first,
            world({ x: 0, y: near.y, z: tread[1] > tread[0] ? a : b }),
            last,
          ]
        : [first, last],
    });
  }

  function portal(
    side: "from" | "to",
  ): IAutoMovieEnvironmentRouteGraph.IPortal {
    const path = body[side];
    const land: IAutoMovieRigidTransform = anchor(path);
    const key: string = qualify(path);
    const opening = pathValue(state.fixtures, path);
    const check = body.fit
      ? body.fit.includes(side)
      : opening?.kind === "opening";
    const { dx, dz, run, own } = side === "from" ? legs[0]! : legs.at(-1)!;
    if (check) builder.attempt(["entries", id, "content", side], () => {
      if (opening?.kind !== "opening")
        throw at([side], "Expected a passage opening");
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
