import type {
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieRandom,
} from "@automovie/interface";

import type { IHumanAnswerDecision } from "./IHumanAnswerDecision";
import type { IHumanAnswerTiming } from "./IHumanAnswerTiming";

type Outcome = IAutoMovieMotionHumanDefenceOutcome.Outcome;

/**
 * Decide when an answer to another movement starts.
 *
 * It starts at `launch + reaction - lead * telegraph`, or when the performer is
 * free if that comes later. `IAutoMovieMotionHumanDefenceOutcome` states the
 * margins of each outcome.
 *
 * A stated outcome draws a margin strictly inside the one its band shares with
 * the plausible margins, then splits the start into a reaction and a lead, each
 * in its own range. Where the bands share none, it fails.
 *
 * @param timing The other movement, the answer and the performer's ranges.
 * @param random The draws. Index 3 gives an unforced lead, and 0 and 1 a forced
 *   margin and lead.
 */
export function decideHumanAnswer(
  timing: IHumanAnswerTiming,
  random: IAutoMovieRandom,
): IHumanAnswerDecision {
  const { launch, hit, telegraph, movement, earliest, outcome }: IHumanAnswerTiming =
    timing;
  const [fastest, slowest] = timing.reactions;
  const [least, most] = timing.leads;
  const begin = (reaction: number, lead: number): number =>
    Math.max(launch + reaction - lead * telegraph, earliest);
  if (outcome === undefined) {
    const lead: number = least + (most - least) * random.float(3);
    return {
      success: true,
      start: begin(timing.reaction, lead),
      reaction: timing.reaction,
      lead,
    };
  }

  const plausible: readonly [number, number] = [
    hit - begin(slowest, least) - movement,
    hit - begin(fastest, most) - movement,
  ];
  const shared = (of: Outcome): readonly [number, number] => {
    const [low, high] = band(of, movement);
    return [Math.max(plausible[0], low), Math.min(plausible[1], high)];
  };
  const [low, high] = shared(outcome);
  if (low > high)
    return {
      success: false,
      reachable: (["inTime", "late", "fail"] as const).filter(
        (of: Outcome): boolean => {
          const [from, to] = shared(of);
          return from <= to;
        },
      ),
      margins: plausible,
    };

  const margin: number = low + (high - low) * (0.02 + 0.96 * random.float(0));
  const offset: number = hit - movement - margin - launch;
  const drawn: number = least + (most - least) * random.float(1);
  const reaction: number = Math.min(
    slowest,
    Math.max(fastest, offset + drawn * telegraph),
  );
  const lead: number =
    reaction === offset + drawn * telegraph
      ? drawn
      : telegraph > 0
        ? Math.min(most, Math.max(least, (reaction - offset) / telegraph))
        : least;
  return { success: true, start: begin(reaction, lead), reaction, lead };
}

/** The margins of an outcome, seconds. */
function band(outcome: Outcome, movement: number): readonly [number, number] {
  if (outcome === "inTime") return [0, Infinity];
  return outcome === "late"
    ? [-0.5 * movement, 0]
    : [-Infinity, -0.5 * movement];
}
