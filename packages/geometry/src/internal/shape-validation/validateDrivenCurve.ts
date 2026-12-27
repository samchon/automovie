import type {
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenCurvePoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/** Require one point or more, with sources that strictly increase. */
export function validateDrivenCurve(
  { points }: IAutoMovieDrivenCurve,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (points.length === 0)
    collector.push(
      "type",
      `${path}.points`,
      "a curve needs at least one point",
      points,
    );
  points.forEach((
    { source }: IAutoMovieDrivenCurvePoint,
    index: number,
  ): void => {
    if (index > 0 && source <= points[index - 1]!.source)
      collector.push(
        "range",
        `${path}.points[${index}].source`,
        `curve sources must strictly increase, but ${source} follows ${points[index - 1]!.source}`,
        source,
      );
  });
}
