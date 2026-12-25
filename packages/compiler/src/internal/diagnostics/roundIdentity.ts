import type { IAutoMovieStagingReportRound } from "@automovie/interface";

/** Stable identifier for one exhausted staging round, used for 1-to-1 finding deduplication. */
export function roundIdentity(round: IAutoMovieStagingReportRound): string {
  return `round:${round.work}:${round.bodies.join(",")}:${round.interval.start}:${round.interval.end}:${round.rounds}:${round.remains.value}:${round.remains.unit}`;
}
