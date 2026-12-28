import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isCoupled } from "../joint-keeping/isCoupled";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import type { IPoseProblem } from "./IPoseProblem";
import { prepareComfort } from "./prepareComfort";
import { reachOfRig } from "./reachOfRig";

/** Greatest turn of one step, radians. A linear step is wrong by about an eighth there. */
const TURN: number = 0.5;

/** Greatest shift of one step, as a part of the reach. */
const SHIFT: number = 0.5;

const DEGREE: number = 180 / Math.PI;

/** What the unknowns of a part are, body by body and in the order of the costs. */
export function listFreedoms(
  { staging, part, near, costs, habits, reach: time }: AutoMovieKinematicsPoseSolve.IProps,
): Pick<IPoseProblem, "bodies" | "bodyIndex" | "freedoms"> {
  const open: ReadonlySet<number> = new Set(habits);
  const bodies: IPoseProblem.IBody[] = [];
  const freedoms: IPoseProblem.IFreedom[] = [];
  const reaches: readonly number[] = part.unknowns.map(({ body }) =>
    reachOfRig(staging.bodies[body]!.rig),
  );
  const partReach: number = reaches.reduce(
    (most: number, one: number): number => Math.max(most, one),
    0,
  );
  const nearByBody: Map<number, IAutoMovieResolvedPose.IBody> = new Map(
    near.bodies.map((one) => [one.body, one]),
  );
  const travelActive: boolean = Boolean(time?.jointsOnly || time?.other !== undefined);
  const travelNeighbours = time && travelActive
    ? (time.other ? [time, time.other] : [time])
        .filter(({ over }) => over > 0)
        .map(({ from, over, direction }) => ({
          byBody: new Map(from.bodies.map((one) => [one.body, one])),
          over,
          direction,
        }))
    : [];
  for (const [index, { body, root, coordinates }] of part.unknowns.entries()) {
    const { rig } = staging.bodies[body]!;
    const start: IAutoMovieResolvedPose.IBody = nearByBody.get(body)!;
    const reach: number = reaches[index]!;
    // A rigid body's world translation is linear; when coupled with a larger bearer in one part,
    // scale its trust-region shift step to the part's reach so it does not throttle its bearer.
    const shiftReach: number =
      coordinates.length === 0 ? Math.max(reach, partReach) : reach;
    const first: number = freedoms.length;
    const place: number = bodies.length;
    const add = (
      one: Omit<IPoseProblem.IFreedom, "body" | "cost" | "habit">,
    ): void => {
      freedoms.push({
        ...one,
        body: place,
        cost: costs[freedoms.length]!,
        habit: open.has(freedoms.length),
      });
    };
    if (root)
      for (let axis: number = 0; axis < 6; ++axis)
        add(axis < 3
          ? { kind: "shift", axis, coordinate: -1, scale: 1, width: 2 * reach, step: SHIFT * shiftReach, comfort: null }
          : { kind: "spin", axis: axis - 3, coordinate: -1, scale: DEGREE, width: 2 * Math.PI, step: TURN, comfort: null });
    const columns: Int32Array = new Int32Array(rig.coordinates.length).fill(-1);
    const travel = travelActive
      ? new Map<number, IPoseProblem.ITravel>()
      : undefined;
    const neighbours = travelNeighbours.map(({ byBody, over, direction }) => ({
      pose: byBody.get(body),
      over,
      direction,
    }));
    for (const coordinate of coordinates) {
      const { unit, least, most } = rig.coordinates[coordinate]!;
      const turns: boolean = unit === "deg";
      const scale: number = turns ? DEGREE : 1;
      // A full turn can have more than one representative. Neither representative alone bounds it.
      if (travel && (!turns || most - least < 360)) {
        const { speed = Infinity, acceleration } = coordinateFreedomOf(rig, coordinate) ?? {};
        if (speed !== Infinity || acceleration !== undefined) {
          let lower = -Infinity;
          let upper = Infinity;
          let slowest = -Infinity;
          let fastest = Infinity;
          let lowest = Infinity;
          let highest = -Infinity;
          let left: IEnd | undefined;
          let right: IEnd | undefined;
          for (const { pose, over, direction } of neighbours) {
            const at = pose?.values[coordinate];
            if (at === undefined) continue;
            lower = Math.max(lower, at - speed * over);
            upper = Math.min(upper, at + speed * over);
            const rate = pose?.rates?.[coordinate];
            if (acceleration === undefined || direction === undefined || rate === undefined) continue;
            // Integrating |v(t) - v(0)| <= a t bounds the departure from
            // the tangent by a t²/2 in either direction of time.
            const tangent = at + direction * rate * over;
            if (direction === 1) left = { tangent, rate, over };
            else right = { tangent, rate, over };
            const room = 0.5 * acceleration * over * over;
            slowest = Math.max(slowest, tangent - room);
            fastest = Math.min(fastest, tangent + room);
            lowest = Math.min(lowest, tangent - room);
            highest = Math.max(highest, tangent + room);
          }
          if (left && right && time?.jointsOnly && acceleration !== undefined &&
              rig.coordinates[coordinate]!.by === null && rig.coordinates[coordinate]!.motion !== "channel") {
            const shared = sharedTravel(left, right, acceleration);
            const lo = Math.max(slowest, shared.least);
            const hi = Math.min(fastest, shared.most);
            // A retry may change either neighbour. Keep the original search
            // when no pair of cubics can meet the bounds from both sides.
            if (Math.max(least, lower, lo) <= Math.min(most, upper, hi)) {
              slowest = lo;
              fastest = hi;
            }
          }
          // Where two tangents exclude each other, no value keeps the limit on both sides.
          // From one interval to the other each side is missed for the sake of the other one.
          // Beyond both of them each side only misses more.
          if (slowest > fastest) [slowest, fastest] = [lowest, highest];
          if (acceleration !== undefined && (slowest > lower || fastest < upper) &&
              Math.max(least, lower, slowest) <= Math.min(most, upper, fastest)) {
            travel.set(coordinate, {
              least: Math.max(lower, slowest), most: Math.min(upper, fastest), speed,
              faster: { least: slowest > lower, most: fastest < upper, acceleration },
            });
          } else if (
            lower !== -Infinity &&
            Math.max(lower, least) <= Math.min(upper, most)
          )
            travel.set(coordinate, { least: lower, most: upper, speed });
        }
      }
      columns[coordinate] = freedoms.length;
      add({
        kind: turns ? "turn" : "slide",
        axis: -1,
        coordinate,
        scale,
        step: turns ? TURN : SHIFT * reach,
        width: Math.min((most - least) / scale, turns ? 2 * Math.PI : 2 * reach),
        comfort: open.has(freedoms.length)
          ? prepareComfort(coordinateFreedomOf(rig, coordinate), 1 / scale)
          : null,
      });
    }
    const inside: Float64Array = start.values.slice();
    for (const coordinate of coordinates) {
      const range = AutoMovieGeometryRigRoomOperations.roomOf(
        rig,
        coordinate,
        inside,
      );
      inside[coordinate] =
        Math.min(Math.max(inside[coordinate]!, range.least), range.most);
    }
    const linkOf: Int32Array = new Int32Array(rig.coordinates.length).fill(-1);
    const mirrors: IPoseProblem.IMirror[] = [];
    for (let linkIndex: number = 0; linkIndex < rig.links.length; ++linkIndex) {
      const { first: linkFirst, count, joint } = rig.links[linkIndex]!;
      for (let offset: number = 0; offset < count; ++offset)
        linkOf[linkFirst + offset] = linkIndex;
      if (count !== 3) continue;
      const u0: number = columns[linkFirst]!;
      const u1: number = columns[linkFirst + 1]!;
      const u2: number = columns[linkFirst + 2]!;
      if (u0 < 0 || u1 < 0 || u2 < 0) continue;
      const middleSum: number | null = mirrorMiddleSum(rig, joint, linkFirst);
      if (middleSum !== null)
        mirrors.push({ first: linkFirst, unknowns: [u0, u1, u2], middleSum });
    }
    bodies.push({
      body,
      rig,
      root,
      first,
      columns,
      reach,
      near: inside,
      travel,
      linkOf,
      mirrors,
    });
  }
  const bodyIndex: Map<number, IPoseProblem.IBody> = new Map(
    bodies.map((one) => [one.body, one]),
  );
  return { bodies, bodyIndex, freedoms };
}

/** Cosine below which two axes are square to each other. */
const SQUARE: number = 1e-9;

interface IEnd {
  readonly tangent: number;
  readonly rate: number;
  readonly over: number;
}

/**
 * Project the common tangent of the two Hermite cubics onto the knot value.
 * For each neighbour the two endpoint acceleration bounds give intervals
 * centred at u + k (x - tangent) / h, with signed duration h, neighbour
 * rate u and k equal to 3 or 3/2. Their radii are k a |h| / 6.
 * A left interval and a right interval must overlap for all four pairs.
 */
function sharedTravel(left: IEnd, right: IEnd, acceleration: number) {
  let least = -Infinity;
  let most = Infinity;
  for (const a of [3, 1.5])
    for (const b of [3, 1.5]) {
      const l = a / left.over;
      const r = b / right.over;
      const centre = left.tangent +
        (r * (right.tangent - left.tangent) + right.rate - left.rate) / (l + r);
      const radius = acceleration * (a * left.over + b * right.over) / (6 * (l + r));
      least = Math.max(least, centre - radius);
      most = Math.min(most, centre + radius);
    }
  return { least, most };
}

/** Twice the angle in degrees between the outer axes about the middle axis, or `null` if ineligible. */
function mirrorMiddleSum(
  rig: IAutoMovieResolvedRig,
  joint: number,
  first: number,
): number | null {
  const { motion } = rig.rig.joints![joint]!;
  if (
    motion.type !== "axes" ||
    motion.axes.some((axis) => axis.motion !== "turn")
  )
    return null;
  for (let offset: number = 0; offset < 3; ++offset) {
    if (rig.coordinates[first + offset]!.by !== null || isCoupled(rig, first + offset))
      return null;
  }
  const [a, b, c] = motion.axes.map(({ direction }) => direction) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  if (
    Math.abs(AutoMovieGeometryVector3.dot(a, b)) > SQUARE ||
    Math.abs(AutoMovieGeometryVector3.dot(b, c)) > SQUARE
  )
    return null;
  return 2 * AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(c, a), b),
    AutoMovieGeometryVector3.dot(c, a),
  ) * DEGREE;
}
