import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

/**
 * Append the walk's direction evidence to the original failure text.
 */
export function formatSolidTraceFailure(
  detail: string,
  directions: readonly AutoMovieGeometrySolidTraceSolve.IDirection[],
): string {
  return (
    detail +
    " | walkFailure=" +
    JSON.stringify(
      { stage: "length-walk", directions },
      (_key: string, value: unknown): unknown => value,
    )
  );
}
