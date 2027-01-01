import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPlayedWay } from "./IPlayedWay";

/**
 * A root base with no named axes is local to the path carrying it.
 * Keep the carrier itself for laying the movement. Pose requests and
 * continuous comparisons need the composed root, before corrections.
 */
export function carryBaseWays(timed: ITimed, stated: readonly IAutoMovieResolvedPieces[]): ITimed {
  if (!timed.ways.length) return timed;
  const { staging, schedule } = timed;
  const implicit = new Map<number, number>();
  for (const [number, { statement, bodies }] of staging.statements.entries()) {
    if (statement.type !== "base" || !statement.root) continue;
    const body = bodies[0]!;
    // Overlapping, ramped or explicitly placed roots do not give a
    // single local transform throughout the carrier.
    implicit.set(body, implicit.has(body) || statement.root.in !== undefined || statement.ramp !== undefined
      ? -1 : number);
  }
  if (!implicit.size) return timed;
  const carried = new Map<IPlayedWay, IPlayedWay>();
  const covered = new Map<IPlayedWay, number>();
  const byBody = new Map(stated.map((one) => [one.body, one]));
  for (const { body, by, interval } of rootSections(timed, false)) {
    if (typeof by !== "object") continue;
    const number = implicit.get(body);
    if (number === undefined || number < 0) continue;
    // A change of holder splits the body history even when the same
    // way still carries its base. Only count an uninterrupted prefix.
    if (interval.start !== (covered.get(by) ?? by.interval.start)) continue;
    covered.set(by, interval.end);
    if (interval.end !== by.interval.end) continue;
    const { frame, in: within } = by.way;
    if (frame.type !== "fixed" || frame.link !== 0 || frame.site !== -1 ||
      within.type !== "fixed" || within.body !== -1) continue;
    const plain = [frame, within].every(({ transform: { position: p, rotation: q } }) =>
      p.x === 0 && p.y === 0 && p.z === 0 && q.x === 0 && q.y === 0 && q.z === 0 && Math.abs(q.w) === 1);
    if (!plain) continue;
    const base = statementInterval(staging, schedule.seconds, number);
    if (base.start > by.interval.start || base.end < by.interval.end) continue;
    const root = byBody.get(body);
    if (!root?.place || !root.attitude || root.holder !== -1) continue;
    carried.set(by, { ...by, carried: { place: root.place, attitude: by.attitude && root.attitude } });
  }
  return carried.size ? { ...timed, ways: timed.ways.map((way) => carried.get(way) ?? way) } : timed;
}
