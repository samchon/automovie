import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/** The builder and reader locate knots by this same binary64 expression. */
export function representableAxis(
  origin: number,
  spacing: number,
  count: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  let previous: number = origin;
  for (let index: number = 1; index < count; ++index) {
    const knot: number = origin + index * spacing;
    if (Math.abs(knot) === Infinity || knot <= previous) {
      collector.push(
        "range",
        path,
        `heightfield spacing must produce distinct knots that do not overflow binary64 at index ${index}`,
        spacing,
      );
      return;
    }
    previous = knot;
  }
}
