import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { saySeconds } from "../moment-times/saySeconds";
import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";
import { cutFinding } from "./cutFinding";
import { frameNeeds } from "./frameNeeds";
import { groupSpan } from "./groupSpan";
import { holdingSpan } from "./holdingSpan";
import { isWithoutLength } from "./isWithoutLength";

/**
 * One finding for each body that a statement needs while it does not exist.
 *
 * A body whose own time has no length is told once, by that time.
 */
export function checkLifetimes(
  { bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
  bodySpans?: readonly (IGroupSpan | null)[],
  holdingStatementSpans?: readonly (IGroupSpan | null)[],
  frameNeedsByStatement?: (
    | readonly (readonly [body: number, moment: number])[]
    | undefined
  )[],
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const lives: readonly (IGroupSpan | null)[] = bodySpans ?? bodies.map(
    (body: IAutoMovieResolvedBody): IGroupSpan | null => groupSpan(groups, body),
  );
  const withoutLength: readonly boolean[] = lives.map(
    (life: IGroupSpan | null): boolean => life !== null && isWithoutLength(groups, life),
  );
  return statements.flatMap((statement: IAutoMovieResolvedStatement, index: number) => {
    const span: IGroupSpan | null = holdingStatementSpans !== undefined
      ? holdingStatementSpans[index]!
      : holdingSpan(groups, statement);
    if (span === null || statement.from < 0) return [];
    let ownFrameNeeds = frameNeedsByStatement?.[index];
    if (ownFrameNeeds === undefined) {
      ownFrameNeeds = statement.frames.flatMap((frame) => frameNeeds(frame));
      if (frameNeedsByStatement !== undefined)
        frameNeedsByStatement[index] = ownFrameNeeds;
    }
    const absent: Set<number> = new Set();
    const check = (body: number, moment: number): void => {
      if (withoutLength[body]) return;
      const life: IGroupSpan | null = lives[body]!;
      const from: number = moment < 0 ? span.from : groups.of[moment]!;
      const to: number = moment < 0 ? span.to : groups.of[moment]!;
      if (from >= 0 && (life === null || from < life.from || to > life.to))
        absent.add(body);
    };
    for (let i: number = 0; i < ownFrameNeeds.length; ++i) {
      const pair = ownFrameNeeds[i]!;
      check(pair[0], pair[1]);
    }
    for (let i: number = 0; i < statement.bodies.length; ++i)
      check(statement.bodies[i]!, -1);
    for (let i: number = 0; i < statement.coordinates.length; ++i)
      check(statement.coordinates[i]!.body, -1);
    return [...absent].map((body: number) => {
      const life: IGroupSpan | null = lives[body];
      return cutFinding({
        kind: "missing",
        value: bodies[body].id,
        expected: "Bodies that exist while the statement needs them",
        reason: `${sayAddress(statement.address)} needs body "${bodies[body].id}" from ${saySeconds(groups.seconds[span.from])} to ${saySeconds(groups.seconds[span.to])}. ${
          life === null
            ? "It never begins to exist."
            : `It exists from ${saySeconds(groups.seconds[life.from])} to ${saySeconds(groups.seconds[life.to])}.`}`,
        fix: "End the statement earlier or begin it later, or let the body exist longer.",
      });
    });
  });
}
