import type {
  IAutoMovieJudgement,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";

/**
 * Write judged windows as the answers of one part of a statement.
 *
 * Neighbours with the same outcome become one answer with the greater miss of both. One that
 * is undecided keeps its own witness and stays apart.
 */
export function writeAnswers(
  part: string | null,
  windows: readonly IAutoMovieJudgement.IWindow[],
): readonly IAutoMovieStagingAnswer[] {
  const answers: IAutoMovieStagingAnswer[] = [];
  for (const { interval, outcome, worst, hidden } of windows) {
    const answer: IAutoMovieStagingAnswer = { interval, part, outcome, worst, ...(hidden && { hidden }) };
    const before: IAutoMovieStagingAnswer | undefined = answers.at(-1);
    const joined: IAutoMovieStagingAnswer | null = before
      ? joinAnswers(before, answer)
      : null;
    if (joined) answers[answers.length - 1] = joined;
    else answers.push(answer);
  }
  return answers;
}

function joinAnswers(
  before: IAutoMovieStagingAnswer,
  behind: IAutoMovieStagingAnswer,
): IAutoMovieStagingAnswer | null {
  if (before.hidden || behind.hidden) return null;
  const [a, b]: readonly [IAutoMovieStagingOutcome, IAutoMovieStagingOutcome] = [
    before.outcome,
    behind.outcome,
  ];
  const interval = { start: before.interval.start, end: behind.interval.end };
  if (a.type === "untested" && b.type === "untested")
    return a.missing === b.missing ? { ...before, interval } : null;
  if (
    !((a.type === "met" &&
    b.type === "met") ||
    (a.type === "nearest" &&
    b.type === "nearest"))
  )
    return null;
  if (a.remains.unit !== b.remains.unit) return null;
  const greater: IAutoMovieStagingAnswer = Math.abs(b.remains.value) > Math.abs(a.remains.value)
    ? behind
    : before;
  if (a.type !== "met" || b.type !== "met" || greater.outcome.type !== "met")
    return { ...greater, interval };
  return {
    ...greater,
    interval,
    outcome: {
      ...greater.outcome,
      by: a.by === "proof" && b.by === "proof" ? "proof" : "samples",
    },
  };
}
