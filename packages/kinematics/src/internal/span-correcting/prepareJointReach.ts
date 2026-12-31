import { AutoMovieGeometryOutwardIntervalOperations } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieResolvedSpan } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { accelerationConflict } from "../frame-adding/accelerationConflict";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { coordinateName } from "../least-work/coordinateName";
import { rateAllowance } from "../least-work/rateAllowance";
import type { ITimed } from "../leg-solving/ITimed";
import { strikesOf } from "../strike-resolving/strikesOf";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";

/**
 * Bound the travel of the open joints between solved knots of one span.
 *
 * A joint of speed v can travel at most v times the elapsed seconds, in degrees or metres.
 * A turn with more than one representation need not take the numerical difference. A blow
 * can cut a movement. Neither supplies a bound here.
 */
export function prepareJointReach(timed: ITimed, span: IAutoMovieResolvedSpan) {
  const joints = span.unknowns.flatMap(({ body, coordinates }) => {
    const { id, rig } = timed.staging.bodies[body]!;
    // A joint id may itself contain a dot. Check the whole rig, including
    // coordinates outside the span, before using a display name as a proof.
    const seen = new Set<string>();
    const ambiguous = new Set<string>();
    if (rig.coordinates.some(({ of }) => of.includes(".")))
      for (let i = 0; i < rig.coordinates.length; ++i) {
        const name = coordinateName(rig, i);
        if (seen.has(name)) ambiguous.add(name);
        seen.add(name);
      }
    return Array.from(coordinates).flatMap((coordinate) => {
      const { motion, least, most, unit } = rig.coordinates[coordinate]!;
      if (motion === "channel" || (unit === "deg" && most - least >= 360))
        return [];
      const { speed, acceleration } = coordinateLimits(id, rig, coordinate);
      const named = speed ?? acceleration;
      return named === null ? [] : [{
        body, coordinate, part: named.part, speed: speed?.limit.value,
        acceleration: acceleration?.limit.value, ambiguous: ambiguous.has(named.part),
      }];
    });
  });
  if (joints.length === 0) return null;
  const rated = joints.some(({ acceleration }) => acceleration !== undefined);

  const bodies = new Set(joints.map(({ body }) => body));
  const cuts = new Set<number>();
  const statements = new Set(span.statements);
  for (const body of bodies)
    for (const number of timed.reads.bodies[body]!.root) statements.add(number);
  for (const number of statements)
    for (const { second, a, b } of strikesOf(timed, number))
      if (bodies.has(a.body) || bodies.has(b.body)) cuts.add(second);
  const sortedCuts: Float64Array = Float64Array.from(cuts).sort();
  const cut = (start: number, end: number): boolean => {
    if (sortedCuts.length === 0) return false;
    let low: number = 0;
    let high: number = sortedCuts.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (sortedCuts[mid]! < start) low = mid + 1;
      else high = mid;
    }
    return low < sortedCuts.length && sortedCuts[low]! <= end;
  };
  const bodyValues = (
    pose: ISolvedKnot["pose"],
  ): ReadonlyMap<number, ISolvedKnot["pose"]["bodies"][number]> => {
    const map: Map<number, ISolvedKnot["pose"]["bodies"][number]> = new Map();
    for (const one of pose.bodies) map.set(one.body, one);
    return map;
  };

  /** Where the two speed intervals cannot meet at any intermediate second. */
  const unreachable = (
    knots: readonly ISolvedKnot[],
  ): NonNullable<ISpanWork["unreachable"]> => {
    const missed = [];
    for (let i = 1; i < knots.length; ++i) {
      const left = knots[i - 1]!;
      const right = knots[i]!;
      const start = left.second;
      const end = right.second;
      if (end <= start || cut(start, end)) continue;
      let phases: ITimed["schedule"]["phases"] | undefined;
      let leftBodies: ReadonlyMap<number, ISolvedKnot["pose"]["bodies"][number]> | undefined;
      let rightBodies: ReadonlyMap<number, ISolvedKnot["pose"]["bodies"][number]> | undefined;
      for (const { body, coordinate, speed, part, ambiguous } of joints) {
        if (speed === undefined) continue;
        leftBodies ??= bodyValues(left.pose);
        rightBodies ??= bodyValues(right.before ?? right.pose);
        const a = leftBodies.get(body)?.values[coordinate];
        const b = rightBodies.get(body)?.values[coordinate];
        if (a === undefined || b === undefined) continue;
        if (Math.abs(a - b) <= speed * (end - start)) continue;
        // Only a phase spanning the whole gap imposes its time allowance
        // on every possible subdivision of that gap.
        phases ??= timed.schedule.phases.filter(({ interval }) =>
          interval.start <= start && end <= interval.end);
        if (phases.length === 0) break;
        const allowed: number = rateAllowance(
          phases, { start, end }, speed, 1, timed.staging.staging.tolerance.time,
        );
        if (beyondReach(a, b, start, end, speed, allowed))
          missed.push({ start, end, body, part, ...(ambiguous && { ambiguous: true }) });
      }
    }
    return missed;
  };

  /**
   * The gaps a joint cannot cross at the given endpoint rates within its acceleration and speed limits.
   *
   * Both rates belong to the proof. Another solve of the two knots can find others, so no gap is
   * told to be impossible here.
   */
  const strained = (
    knots: readonly ISolvedKnot[],
  ): readonly IAutoMovieMotionInterval[] => {
    if (!rated) return [];
    const { schedule: { phases }, staging: { staging: { tolerance } } } = timed;
    return knots.slice(1).flatMap((right, index): readonly IAutoMovieMotionInterval[] => {
      const left = knots[index]!;
      const gap = { start: left.second, end: right.second };
      if (gap.end <= gap.start || cut(gap.start, gap.end)) return [];
      // As for a speed, only a phase over all of the gap has one allowance for each part of it.
      const whole = phases.filter(({ interval }) => interval.start <= gap.start && gap.end <= interval.end);
      if (whole.length === 0) return [];
      const leftBodies = bodyValues(left.pose);
      const rightBodies = bodyValues(right.before ?? right.pose);
      const isStrained = joints.some(({ body, coordinate, acceleration, speed }) => {
        if (acceleration === undefined) return false;
        const read = (
          second: number,
          map: ReadonlyMap<number, ISolvedKnot["pose"]["bodies"][number]>,
        ) => {
          const one = map.get(body);
          const rate = one?.rates?.[coordinate];
          return one === undefined || rate === undefined
            ? null
            : { second, time: 0, value: one.values[coordinate]!, tolerance: 0, rate };
        };
        const [from, to] = [read(left.second, leftBodies), read(right.second, rightBodies)];
        return from !== null && to !== null && accelerationConflict(
          from, to, acceleration + rateAllowance(whole, gap, acceleration, 2, tolerance.time),
          undefined, speed === undefined ? undefined : speed + rateAllowance(whole, gap, speed, 1, tolerance.time),
        ) !== null;
      });
      return isStrained ? [gap] : [];
    });
  };

  /**
   * The knots that miss a place because a joint needs its full speed or acceleration.
   *
   * Of both neighbours the one counts to which such a joint uses the greater share of its way, and both where the joint
   * goes from one to the other at its full speed. Adjacent knots that are held by the same neighbour belong to one run.
   *
   * @param isFree Whether another pose may be found at a second without the neighbour.
   */
  const pressed = (
    knots: readonly ISolvedKnot[],
    isFree: (second: number) => boolean,
  ): readonly IPressed[] => {
    const toward: readonly (readonly number[])[] = knots.map((knot, index) => {
      if (!isFree(knot.second)) return [];
      type Limit = Pick<(typeof joints)[number], "body" | "coordinate" | "speed" | "acceleration">;
      const held = joints.flatMap<Limit>(({ body, part, coordinate, speed, acceleration }) => {
        const binds = (field: "speed" | "acceleration") =>
          knot.parts.some(({ answers }) => answers.some(({ outcome }) =>
            (outcome.type === "nearest" || outcome.type === "impossible") && outcome.against.some((one) =>
              one.type === "limit" && one.field === field && one.part === part &&
              one.body === timed.staging.bodies[body]!.id)));
        if (speed !== undefined && binds("speed")) return [{ body, coordinate, speed, acceleration: undefined }];
        return acceleration !== undefined && binds("acceleration")
          ? [{ body, coordinate, speed: undefined, acceleration }] : [];
      });
      const shares: readonly number[] = SIDES.map((side) => {
        const other = knots[index + side];
        if (other === undefined) return 0;
        const [left, right] = side > 0 ? [knot, other] : [other, knot];
        if (right.second <= left.second || cut(left.second, right.second)) return 0;
        const h = right.second - left.second;
        return held.reduce((most, { body, coordinate, speed, acceleration }) => {
          const [a, b] = [left.pose, right.before ?? right.pose].map(({ bodies }) =>
            bodies.find((one) => one.body === body));
          if (!a || !b) return most;
          const way = b.values[coordinate]! - a.values[coordinate]!;
          if (speed !== undefined) return Math.max(most, Math.round((SHARES * Math.abs(way)) / (speed * h)));
          // Only the neighbour's connected tangent constrains this solve.
          const rate = (side > 0 ? b : a).rates?.[coordinate];
          if (rate === undefined || !acceleration) return most;
          return Math.max(most, Math.round((SHARES * Math.abs(way - rate * h)) / (0.5 * acceleration * h * h)));
        }, 0);
      });
      const greatest: number = Math.max(...shares);
      return SIDES.filter((_, at) => greatest > 0 && shares[at] === greatest);
    });
    return knots.flatMap(({ second }, index): readonly IPressed[] => SIDES.flatMap((side) => {
      if (toward[index]!.includes(side)) return [];
      const run: number[] = [];
      for (let at: number = index - side; toward[at]?.includes(side); at -= side) run.unshift(knots[at]!.second);
      return run.length === 0 ? [] : [{ by: second, run }];
    }));
  };

  /** A new knot can approach a neighbour on either side, but never across a blow. */
  const between = (
    second: number,
    left: ISolvedKnot | undefined,
    right: ISolvedKnot | undefined,
  ): AutoMovieKinematicsPoseSolve.IReach | undefined => {
    const beside = [left, right].flatMap((one) => {
      if (
        !one || one.second === second || cut(Math.min(second, one.second), Math.max(second, one.second))
      )
        return [];
      const from = one.second > second ? (one.before ?? one.pose) : one.pose;
      if (span.unknowns.some(({ body }) => !from.bodies.some((item) => item.body === body)))
        return [];
      // The neighbour stays fixed during this solve only. Its rate can
      // narrow the search, but cannot prove a span impossible on a retry.
      const direction: 1 | -1 = one.second < second ? 1 : -1;
      return [{ from, over: Math.abs(one.second - second), ...(rated && { direction }) }];
    });
    const [first, other] = beside;
    return first === undefined
      ? undefined
      : { ...first, jointsOnly: true, ...(other && { other }) };
  };
  return { between, pressed, strained, unreachable };
}

/** The neighbour behind a knot and the one before it. */
const SIDES: readonly number[] = [1, -1];

/** Parts into which the way of a joint at its full speed is counted, so that rounding tells no two shares apart. */
const SHARES: number = 1e6;

/** Knots that miss a place because one neighbour holds a joint back. */
interface IPressed {
  /** Second of the neighbour. */
  readonly by: number;

  /** Seconds of the knots, the farthest from the neighbour first. */
  readonly run: readonly number[];
}

/** A speed or an elapsed time rounded up cannot exclude a reachable endpoint. */
function beyondReach(a: number, b: number, start: number, end: number, speed: number, allowed: number): boolean {
  const { pointOutwardInterval: point, addOutwardIntervals: add, multiplyOutwardIntervals: times } = AutoMovieGeometryOutwardIntervalOperations;
  try {
    const distance = add(point(Math.max(a, b)), point(-Math.min(a, b)));
    const seconds = add(point(end), point(-start));
    return distance[0] > times(seconds, add(point(speed), point(allowed)))[1];
  } catch {
    // An overflow leaves no finite enclosure to rule out this gap.
    return false;
  }
}
