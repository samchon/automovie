import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IRelationShareRow } from "../solve-order/IRelationShareRow";
import { frameBodies } from "../solve-order/frameBodies";
import { relationShares } from "../solve-order/relationShares";
import { wholeLeaders } from "../solve-order/wholeLeaders";
import type { IPhaseHolders } from "./IPhaseHolders";
import { spanOf } from "./spanOf";

/**
 * Tell for each body and each phase in which it exists in whose frame its root is
 * curved.
 *
 * Who leads is asked of the order of the solve, so a body is written in the frame of the
 * one that carries it there. What is added is the time: a holder counts for a whole
 * phase.
 *
 * @param shares The share of each relation of each phase, where somebody has them already.
 */
export function readHolders(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  shares: readonly (readonly IRelationShareRow[])[] = schedule.phases.map(
    (_, phase) => relationShares(staging, schedule, phase),
  ),
): readonly AutoMovieKinematicsHolderReading.IHeld[] {
  const phases: readonly IPhaseHolders[] = shares.map((rows) =>
    holdPhase(staging, rows),
  );
  return staging.bodies.flatMap((one, body) => {
    const existence: IAutoMovieMotionInterval | null = spanOf(
      schedule,
      one.from,
      one.to,
    );
    if (!existence) return [];
    return schedule.phases.flatMap(({ interval }, phase) => {
      if (interval.start < existence.start || interval.end > existence.end)
        return [];
      const { holders, givers } = phases[phase]!;
      return [
        {
          body,
          phase,
          holder: holders[body]!,
          relations: Int32Array.from(givers[body]!),
        },
      ];
    });
  });
}

/**
 * A leader whose frame is not rigid in a link names no axes that a player could read,
 * and the world holds the body then. The same holds for a leader that is the world.
 */
function holdPhase(
  staging: IAutoMovieResolvedStaging,
  rows: readonly IRelationShareRow[],
): IPhaseHolders {
  const givers: readonly number[][] = staging.bodies.map(() => []);
  const rigid: Set<number> = new Set();
  const ordered = rows.every((row, i) => !i || rows[i - 1]!.relation <= row.relation)
    ? rows
    : [...rows].sort((a, b) => a.relation - b.relation);
  for (const { relation, share } of ordered) {
    if (share === null) continue;
    const { frames } = staging.statements[relation]!;
    for (const side of [0, 1] as const) {
      const followers: readonly number[] = frameBodies(frames[side]!);
      if (share !== 1 - side && followers.length === 1)
        givers[followers[0]!]!.push(relation);
    }
    const leading: IAutoMovieResolvedFrame = frames[share === 1 ? 0 : 1]!;
    if (leading.type === "fixed" && leading.body >= 0) rigid.add(relation);
  }
  return {
    givers,
    holders: wholeLeaders(staging, rows).map(
      (relation, body) => (!staging.bodies[body]!.fixed && rigid.has(relation)
        ? relation
        : -1),
    ),
  };
}
