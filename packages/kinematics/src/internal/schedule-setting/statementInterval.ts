import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/** The seconds of a statement. A single moment begins and ends at one second. One without a moment never holds, so its begin lies behind its end. */
export function statementInterval(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  statement: number,
): IAutoMovieMotionInterval {
  const { from, to }: IAutoMovieResolvedStatement = staging.statements[statement]!;
  return from < 0
    ? { start: Infinity, end: -Infinity }
    : { start: seconds[from]!, end: seconds[to]! };
}
