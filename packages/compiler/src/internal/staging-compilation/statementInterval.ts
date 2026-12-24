import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** The seconds of a statement. A single moment begins and ends at one second. */
export function statementInterval(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  statement: number,
): IAutoMovieMotionInterval {
  const { from, to }: IAutoMovieResolvedStatement = staging.statements[statement]!;
  return { start: seconds[from]!, end: seconds[to]! };
}
