import type { IAutoMovieResolvedSpan } from "@automovie/interface";

/** Whether a span has the time, the statements and the unknowns of another one. */
export function coversSpan(
  outer: IAutoMovieResolvedSpan,
  inner: IAutoMovieResolvedSpan,
): boolean {
  return (
    outer.interval.start <= inner.interval.start &&
    inner.interval.end <= outer.interval.end &&
    inner.statements.every((statement) => outer.statements.includes(statement)) &&
    inner.unknowns.every((unknown) =>
      outer.unknowns.some(
        (other) =>
          other.body === unknown.body &&
          (other.root || !unknown.root) &&
          unknown.coordinates.every((coordinate) => other.coordinates.includes(coordinate)),
      ),
    )
  );
}
