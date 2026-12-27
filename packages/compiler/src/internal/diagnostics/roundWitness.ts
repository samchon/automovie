import type {
  IAutoMovieSolverWitness,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

/** Structured solver witness identifying one exhausted staging round without prose scraping. */
export function roundWitness(
  round: IAutoMovieStagingReportRound,
): IAutoMovieSolverWitness {
  return {
    task: `round:${round.work}:${JSON.stringify(round.bodies)}`,
    measured: round.remains.value,
    unit: round.remains.unit,
    interval: { start: round.interval.start, end: round.interval.end },
  };
}
