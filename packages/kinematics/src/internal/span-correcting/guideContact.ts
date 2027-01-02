import type { IAutoMovieResolvedPose, IAutoMovieResolvedSpan } from "@automovie/interface";

import { freedomOf } from "../joint-keeping/freedomOf";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * A previous layer can bend a redundant limb away from two planted poses
 * and back. When the same resting angle was solved at both ends, use
 * that angle to start each split. When a joint reaches a stop, start
 * between its two solved values so the stop does not propagate backwards
 * through the contact. The contact solve retains all its rows.
 */
export function guideContact(
  { staging, schedule, reads }: ITimed,
  span: IAutoMovieResolvedSpan,
  steady: boolean,
): (
  before: ISolvedKnot,
  after: ISolvedKnot,
  pose: IAutoMovieResolvedPose,
  second: number,
  open: IAutoMovieResolvedSpan["unknowns"],
) => IAutoMovieResolvedPose {
  const named = new Map<number, Set<number>>();
  if (steady) {
    for (const { statement, coordinates } of staging.statements) {
      if (statement.type === "relation") continue;
      for (const own of coordinates) {
        const set = named.get(own.body) ?? new Set<number>();
        for (const axis of own.coordinates) set.add(axis);
        named.set(own.body, set);
      }
    }
  }
  const index = (open: IAutoMovieResolvedSpan["unknowns"]) =>
    new Map(open.map(({ body, coordinates }) => [body, coordinates]));
  const all = index(span.unknowns);
  return (before, after, pose, second, open) => {
    const share = (second - before.second) / (after.second - before.second);
    if (!(share > 0 && share < 1)) return pose;
    // A declaration can close an axis on just one side of the span.
    const candidates = open === span.unknowns ? all : index(open);
    const bodies = pose.bodies.slice();
    const start = new Map(before.pose.bodies.map((one) => [one.body, one]));
    const end = new Map((after.before ?? after.pose).bodies.map((one) => [one.body, one]));
    for (const [i, part] of pose.bodies.entries()) {
      const { body } = part;
      const a = start.get(body);
      const b = end.get(body);
      if (!a?.rates || !b?.rates) continue;
      let values: Float64Array | undefined;
      const { rig } = staging.bodies[body]!;
      for (const axis of candidates.get(body) ?? []) {
        const from = a.values[axis]!;
        const to = b.values[axis]!;
        const { least, most, unit } = rig.coordinates[axis]!;
        const tolerance = coordinateTolerance(rig, axis, staging.staging.tolerance);
        const resting = steady && !named.get(body)?.has(axis) &&
          from === to && a.rates[axis] === 0 && b.rates[axis] === 0;
        const reachesStop = unit === "deg" && Math.abs(to - from) > tolerance &&
          (Math.min(from, to) <= least + tolerance || Math.max(from, to) >= most - tolerance);
        if (!resting && !reachesStop) continue;
        if (reachesStop) {
          const freedom = freedomOf(rig, axis);
          if (!freedom || freedom.rangeBy || freedom.speed !== undefined || freedom.acceleration !== undefined)
            continue;
        }
        const value = from + share * (to - from);
        if (Math.abs(part.values[axis]! - value) <= tolerance) continue;
        if (!span.statements.some((index) => {
          const { statement, from, to } = staging.statements[index]!;
          return statement.type === "relation" && statement.meet === "frames" &&
            schedule.seconds[from]! <= before.second && schedule.seconds[to]! >= after.second &&
            reads.statements[index]!.unknowns.some((own) => own.body === body && own.coordinates.includes(axis));
        })) continue;
        (values ??= part.values.slice())[axis] = value;
      }
      if (values) bodies[i] = { ...part, values };
    }
    return bodies.some((part, index) => part !== pose.bodies[index]) ? { bodies } : pose;
  };
}
