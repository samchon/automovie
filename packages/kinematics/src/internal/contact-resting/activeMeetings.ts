import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { reachedSpans } from "../span-correcting/reachedSpans";
import { meetsAtCut } from "../staged-motion/beforeCut";

/** Expand each active law once, in order of precedence. */
export function* activeMeetings(
  timed: Pick<ITimed, "staging" | "holders" | "schedule">,
  second: number,
  asked: number | null,
): Iterable<{
  readonly statement: number;
  readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;
  readonly sides: readonly (readonly IPart[])[];
}> {
  const { staging, schedule: { seconds } } = timed;
  const first = asked ?? 0;
  for (let number = asked ?? staging.statements.length - 1; number >= first; --number) {
    const entry = staging.statements[number];
    if (entry?.statement.type !== "meeting") continue;
    const { statement, sets } = entry;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (!(during.start <= second && second <= during.end) || !meetsAtCut(entry, seconds, second)) continue;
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
    yield { statement: number, law: statement.law, sides };
  }
}

/** A link of a body. */
interface IPart {
  readonly body: number;
  readonly link: number;
}
