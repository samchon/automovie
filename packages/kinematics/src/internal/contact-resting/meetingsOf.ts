import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { reachedSpans } from "../span-correcting/reachedSpans";

/**
 * List what is stated at a second about the touches of one link, the statement that counts first in
 * front.
 *
 * @param asked Number of the only statement to look at, or `null` for all.
 */
export function meetingsOf(
  timed: Pick<ITimed, "staging" | "holders" | "schedule">,
  second: number,
  part: IPart,
  asked: number | null = null,
): readonly IMeeting[] {
  const { staging, schedule: { seconds } } = timed;
  const found: IMeeting[] = [];
  for (const [number, { statement, sets }] of staging.statements.entries()) {
    if (statement.type !== "meeting" || (asked !== null &&
      number !== asked))
      continue;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (!(during.start <= second && second <= during.end)) continue;
    const sides: readonly (readonly IPart[])[] = [statement.a, statement.b].map((
      side,
      index,
    ) =>
      reachedSpans(timed, sets[index]!, side.only !== undefined, during)
        .filter((span) => span.during.start <= second && second <= span.during.end)
        .flatMap(({ on, only }) => only ?? on.map((body) => ({ body, link: null, solids: null })))
        .flatMap(({ body, link }) => (link === null ? staging.bodies[body]!.rig.links.map((
          _,
          own,
        ) => ({ body, link: own })) : [{ body, link }])),
    );
    const isOn = (side: number): boolean => sides[side]!.some(
      ({ body, link }) => body === part.body && link === part.link,
    );
    if (isOn(0))
      found.push({ statement: number, law: statement.law, isSecond: false, others: sides[1]! });
    else if (isOn(1))
      found.push({ statement: number, law: statement.law, isSecond: true, others: sides[0]! });
  }
  return found.reverse();
}

/** A link of a body. */
interface IPart {
  readonly body: number;
  readonly link: number;
}

/** A stated law as one link sees it. */
interface IMeeting {
  /** Number of the statement. */
  readonly statement: number;

  readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;

  /** Whether the link is on the second side of the statement. */
  readonly isSecond: boolean;

  /** The links on the other side. */
  readonly others: readonly IPart[];
}
