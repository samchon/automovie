import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * List the links of a body that a relation, a goal or a path ties to something outside of it.
 *
 * A body that this one carries goes with it and ties it to nothing. Neither does a statement between
 * two of its own links.
 */
export function tiedLinks(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  interval: IAutoMovieMotionInterval,
): readonly ITied[] {
  const carried = new Set<number>();
  for (const piece of pieces)
    if (piece.holder !== -1 && piece.body !== body && overlapInTime(piece.interval, interval))
      carried.add(piece.holder);
  return staging.statements.flatMap((
    { statement, frames },
    number,
  ): readonly ITied[] => {
    if (
      statement.type !== "relation" && statement.type !== "goal" && statement.type !== "path"
    )
      return [];
    const time: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (time.end < interval.start || interval.end < time.start) return [];
    if (carried.has(number)) return [];
    const own: readonly number[] = frames.flatMap((frame) => (frame.type === "fixed" && frame.body === body ? [frame.link] : []));
    return own.length === frames.length
      ? []
      : own.map((link) => ({ statement: number, link, interval: time }));
  });
}

/** A link with what holds it. */
interface ITied {
  /** Number of the statement. */
  readonly statement: number;

  /** Number of the link. */
  readonly link: number;

  /** Seconds of the statement. */
  readonly interval: IAutoMovieMotionInterval;
}
