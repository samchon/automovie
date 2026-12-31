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
  for (let i: number = 0; i < pieces.length; ++i) {
    const piece = pieces[i]!;
    if (
      piece.holder !== -1 &&
      piece.body !== body &&
      overlapInTime(piece.interval, interval)
    )
      carried.add(piece.holder);
  }
  const out: ITied[] = [];
  for (let number: number = 0; number < staging.statements.length; ++number) {
    if (carried.has(number)) continue;
    const { statement, frames } = staging.statements[number]!;
    if (
      statement.type !== "relation" &&
      statement.type !== "goal" &&
      statement.type !== "path"
    )
      continue;
    let ownCount: number = 0;
    for (let i: number = 0; i < frames.length; ++i) {
      const frame = frames[i]!;
      if (frame.type === "fixed" && frame.body === body) ++ownCount;
    }
    if (ownCount === 0 || ownCount === frames.length) continue;
    const time: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (time.end < interval.start || interval.end < time.start) continue;
    for (let i: number = 0; i < frames.length; ++i) {
      const frame = frames[i]!;
      if (frame.type === "fixed" && frame.body === body)
        out.push({ statement: number, link: frame.link, interval: time });
    }
  }
  return out;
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
