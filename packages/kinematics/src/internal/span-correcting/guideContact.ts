import type { IAutoMovieResolvedPose, IAutoMovieResolvedSpan } from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * A previous layer can bend a redundant limb away from two planted poses
 * and back. When the same resting angle was solved at both ends, use
 * that angle to start each split. The contact solve retains all its rows.
 */
export function guideContact(
  { staging, schedule, reads }: ITimed,
  span: IAutoMovieResolvedSpan,
): (before: ISolvedKnot, after: ISolvedKnot, pose: IAutoMovieResolvedPose) => IAutoMovieResolvedPose {
  const named = new Map<number, Set<number>>();
  for (const { statement, coordinates } of staging.statements) {
    if (statement.type === "relation") continue;
    for (const own of coordinates) {
      const set = named.get(own.body) ?? new Set<number>();
      for (const axis of own.coordinates) set.add(axis);
      named.set(own.body, set);
    }
  }
  const candidates = new Map(span.unknowns.map(({ body, coordinates }) => [
    body, coordinates.filter((axis) => !named.get(body)?.has(axis)),
  ]));
  return (before, after, pose) => {
    const bodies = pose.bodies.slice();
    const start = new Map(before.pose.bodies.map((one) => [one.body, one]));
    const end = new Map((after.before ?? after.pose).bodies.map((one) => [one.body, one]));
    for (const [i, part] of pose.bodies.entries()) {
      const { body } = part;
      const a = start.get(body);
      const b = end.get(body);
      if (!a?.rates || !b?.rates) continue;
      let values: Float64Array | undefined;
      for (const axis of candidates.get(body) ?? []) {
        const from = a.values[axis]!;
        if (from !== b.values[axis] || a.rates[axis] !== 0 || b.rates[axis] !== 0 ||
          Math.abs(part.values[axis]! - from) <= coordinateTolerance(
            staging.bodies[body]!.rig, axis, staging.staging.tolerance,
          )) continue;
        if (!span.statements.some((index) => {
          const { statement, from, to } = staging.statements[index]!;
          return statement.type === "relation" && statement.meet === "frames" &&
            schedule.seconds[from]! <= before.second && schedule.seconds[to]! >= after.second &&
            reads.statements[index]!.unknowns.some((own) => own.body === body && own.coordinates.includes(axis));
        })) continue;
        (values ??= part.values.slice())[axis] = from;
      }
      if (values) bodies[i] = { ...part, values };
    }
    return { bodies };
  };
}
