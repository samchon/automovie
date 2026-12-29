import type { IAutoMovieStaging } from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { sameInput } from "../span-recalling/sameInput";
import type { IPlayedStaging } from "./IPlayedStaging";

/**
 * After admission and scheduling, keep a requested movement when only the
 * keyed values of entirely unread, independent bodies have changed.
 * Compare the resolved clock and the rigs too. A shared instant or a change
 * to a rig outside the picture can affect even a motion with a channel mask.
 */
export function keepDemandedBase(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  before: IPlayedStaging,
): IPlayedStaging.IPlayedBasis | undefined {
  const { demand, staging } = timed;
  const basis = before.reportBasis;
  if (!demand || !before.asked?.demand?.outputs || before.asked.continues ||
      before.asked.demand.report || before.asked.demand.horizon !== undefined ||
      before.asked.demand.point || before.legs?.length !== 1 || before.findings.length ||
      basis.type !== "played" || basis.loose.length || basis.measured.length ||
      timed.begin !== 0 || timed.cut !== null || timed.rigs || timed.requests.length ||
      staging.staging.clearance !== null || staging.cycles.length || staging.choices.length ||
      staging.leftOut?.length || !staging.bodies.every(({ fixed }) => fixed) ||
      !staging.statements.every(({ statement }) =>
        statement.type === "instant" || (statement.type === "base" && statement.pace.type === "keyed")))
    return undefined;
  const prior = basis.timed;
  const old = prior.staging;
  if (!sameInput(prior.demand, demand) || !sameInput(prior.schedule, timed.schedule) ||
      !sameInput(old.bodies, staging.bodies) || !sameInput(prior.reads, timed.reads) ||
      !sameInput(old.leftOut, staging.leftOut) ||
      old.statements.length !== staging.statements.length) return undefined;

  const needed = new Set(demand.unknowns.flatMap(({ unknown }) =>
    unknown.root || unknown.coordinates.length ? [staging.bodies[unknown.body]!.id] : []));
  // Ignore only finite channel values on unread bodies. Key times, rates,
  // channel names, root poses and the declaration order must still match.
  const project = ({ statements, ...rest }: IAutoMovieStaging) => ({
    ...rest,
    statements: statements.map((one) =>
      one.type !== "base" || needed.has(one.body) || one.pace.type !== "keyed"
        ? one
        : {
            ...one,
            keys: one.keys.map((key) => ({
              ...key,
              values: key.values.map((value) =>
                Number.isFinite(value.value) ? { ...value, value: 0 } : value),
            })),
          }),
  });
  if (!sameInput(project(old.staging), project(staging.staging))) return undefined;
  for (const [index, one] of staging.statements.entries()) {
    const { statement } = one;
    const previous = old.statements[index]!;
    if (statement.type === "base" && !needed.has(statement.body)) {
      if (!sameInput({ ...previous, statement }, one)) return undefined;
    } else if (!sameInput(previous, one)) return undefined;
  }
  return basis;
}
