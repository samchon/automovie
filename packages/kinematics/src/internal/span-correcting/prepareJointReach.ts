import { AutoMovieGeometryOutwardIntervalOperations as Interval } from "@automovie/geometry";
import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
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
  const cut = (start: number, end: number): boolean => {
    for (const second of cuts)
      if (start <= second && second <= end) return true;
    return false;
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
      for (const { body, coordinate, speed, part, ambiguous } of joints) {
        if (speed === undefined) continue;
        const a = left.pose.bodies.find(
          (one) => one.body === body,
        )?.values[coordinate];
        const b = (right.before ?? right.pose).bodies.find(
          (one) => one.body === body,
        )?.values[coordinate];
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
  return { between, unreachable };
}

/** A speed or an elapsed time rounded up cannot exclude a reachable endpoint. */
function beyondReach(a: number, b: number, start: number, end: number, speed: number, allowed: number): boolean {
  const { pointOutwardInterval: point, addOutwardIntervals: add, multiplyOutwardIntervals: times } = Interval;
  try {
    const distance = add(point(Math.max(a, b)), point(-Math.min(a, b)));
    const seconds = add(point(end), point(-start));
    return distance[0] > times(seconds, add(point(speed), point(allowed)))[1];
  } catch {
    // An overflow leaves no finite enclosure to rule out this gap.
    return false;
  }
}
