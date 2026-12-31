import type { AutoMovieResolvedNumbers, IAutoMovieMotionInterval, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { reachedSpans } from "../span-correcting/reachedSpans";
import { meetsAtCut } from "../staged-motion/meetsAtCut";
import { meetingStatementsOf } from "./meetingStatementsOf";

/** Expand each active law once, in order of precedence. */
export function* activeMeetings(
  timed: Pick<ITimed, "staging" | "holders" | "schedule">,
  second: number,
  asked: number | null,
  statements?: Int32Array,
): Iterable<{
  readonly statement: number;
  readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;
  readonly sides: readonly (readonly IPart[])[];
}> {
  const { staging, schedule: { seconds } } = timed;
  const indices: readonly number[] | Int32Array = asked !== null
    ? (staging.statements[asked]?.statement.type === "meeting" ? [asked] : EMPTY_INDICES)
    : statements ?? meetingStatementsOf(staging);
  for (let i: number = 0; i < indices.length; ++i) {
    const number: number = indices[i]!;
    const entry = staging.statements[number]!;
    const { statement, sets } = entry;
    if (statement.type !== "meeting") continue;
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (during.start > second || second > during.end || !meetsAtCut(entry, seconds, second)) continue;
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

const EMPTY_INDICES: readonly number[] = [];

/** A link of a body. */
interface IPart {
  readonly body: number;
  readonly link: number;
}
