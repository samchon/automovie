import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";
import { checkHolders } from "./checkHolders";
import { checkIntervals } from "./checkIntervals";
import { checkLifetimes } from "./checkLifetimes";
import { checkLoads } from "./checkLoads";
import { checkSeconds } from "./checkSeconds";
import { dividePhases } from "./dividePhases";
import { groupMoments } from "./groupMoments";
import { groupSpan } from "./groupSpan";
import { isWithoutLength } from "./isWithoutLength";
import { nearestCut } from "./nearestCut";

/**
 * Join near moments, check what only times can show and divide the time into phases.
 *
 * The phases stand beside all that is told. What has no length is in none of them, and
 * bodies, loads and holders are read without it, so no finding repeats another.
 */
export function cutPhases(
  { staging, seconds, missed, onBoundary }: AutoMovieKinematicsPhaseCut.IProps,
  attachments?: ReadonlyMap<string, AutoMovieKinematicsPhaseCut.IAttachmentPair | undefined>,
): IAutoMovieStagingResult<IAutoMovieResolvedSchedule, IAutoMovieResolvedSchedule> {
  const nearest: number = nearestCut(staging.staging.tolerance.time);
  const groups: IMomentGroups = groupMoments(seconds, nearest, staging.statements, staging.bodies, onBoundary);
  const joined: Float64Array = seconds.map(
    (second: number, moment: number): number =>
      groups.of[moment] < 0 ? second : groups.seconds[groups.of[moment]],
  );
  const bodySpans: readonly (IGroupSpan | null)[] = staging.bodies.map((body) =>
    groupSpan(groups, body),
  );
  const statementSpans: readonly (IGroupSpan | null)[] = staging.statements.map((statement) =>
    groupSpan(groups, statement),
  );
  const holdingBodySpans: readonly (IGroupSpan | null)[] = bodySpans.map((span) =>
    span === null || isWithoutLength(groups, span) ? null : span,
  );
  const holdingStatementSpans: readonly (IGroupSpan | null)[] = statementSpans.map((span) =>
    span === null || isWithoutLength(groups, span) ? null : span,
  );
  const frameNeedsByStatement: (
    | readonly (readonly [body: number, moment: number])[]
    | undefined
  )[] = Array.from({ length: staging.statements.length }, (): undefined => undefined);
  const phases: readonly IAutoMovieResolvedPhase[] = dividePhases(
    staging,
    groups,
    holdingBodySpans,
    holdingStatementSpans,
  );
  const value: IAutoMovieResolvedSchedule = { seconds: joined, phases, missed };
  const groupsOfErrors = [
    checkSeconds(staging, seconds, nearest),
    checkIntervals(staging, groups, seconds, bodySpans, statementSpans),
    checkLifetimes(
      staging,
      groups,
      bodySpans,
      holdingStatementSpans,
      frameNeedsByStatement,
    ),
    checkLoads(staging, phases, joined),
    checkHolders(staging, groups, holdingStatementSpans, frameNeedsByStatement, attachments),
  ];
  return groupsOfErrors.every((group) => group.length === 0)
    ? { success: true, value }
    : { success: false, value, errors: groupsOfErrors.flat() };
}
