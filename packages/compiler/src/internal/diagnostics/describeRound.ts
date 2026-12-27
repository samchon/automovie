import type { IAutoMovieStagingReportRound } from "@automovie/interface";

/** Format the finding prose for one exhausted staging round. */
export function describeRound(round: IAutoMovieStagingReportRound): string {
  const { work, bodies, interval, rounds, remains }: IAutoMovieStagingReportRound = round;
  return `The ${work} rounds for ${bodies.join(", ")} stopped after ${rounds} rounds from ${interval.start} s to ${interval.end} s with ${remains.value} ${remains.unit} remaining in the last attempt.`;
}
