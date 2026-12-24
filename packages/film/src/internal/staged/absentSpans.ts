import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

/**
 * The parts of an interval in which a body has no state.
 *
 * @param exists The seconds of its existence, in order and apart.
 */
export function absentSpans(
  exists: IAutoMovieStagedBody["exists"], { start, end }: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval[] {
  const gaps: IAutoMovieMotionInterval[] = [];
  let from: number = start;
  for (const span of exists) {
    if (span.end < from) continue;
    if (span.start > end) break;
    if (span.start > from) gaps.push({ start: from, end: span.start });
    from = span.end;
  }
  if (from < end) gaps.push({ start: from, end });
  return gaps;
}
