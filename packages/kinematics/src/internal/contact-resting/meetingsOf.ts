import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { activeMeetings } from "./activeMeetings";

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
  const found: IMeeting[] = [];
  for (const { statement, law, sides } of activeMeetings(timed, second, asked)) {
    const isOn = (side: number): boolean => sides[side]!.some(
      ({ body, link }) => body === part.body && link === part.link,
    );
    if (isOn(0))
      found.push({ statement, law, isSecond: false, others: sides[1]! });
    else if (isOn(1))
      found.push({ statement, law, isSecond: true, others: sides[0]! });
  }
  return found;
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
