import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";

/**
 * The seconds in which a statement counts, or `null` when it never does.
 *
 * What begins at a moment that never comes does not count, and what ends at one goes on to the
 * end of the staging. A group that is called off takes it along.
 */
export function statementSpan(
  { staging, schedule: { seconds } }: Pick<AutoMovieKinematicsMotionAddition.IProps, "staging" | "schedule">,
  statement: number,
): IAutoMovieMotionInterval | null {
  const { from, to, cuts } = staging.statements[statement]!;
  const last: number = seconds[1]!;
  const start: number = seconds[from]!;
  const end: number = [to, ...cuts].reduce(
    (least: number, moment: number): number => (seconds[moment]! < least
      ? seconds[moment]!
      : least),
    last,
  );
  const called: boolean = cuts.some((moment) => seconds[moment]! <= start);
  return start <= end && !called ? { start, end } : null;
}
