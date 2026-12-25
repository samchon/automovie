import type { IAutoMovieResolvedPieces } from "@automovie/interface";

/** Whether the curves below a correction state the attitude of a body's root. */
export function hasAttitudeBelow(
  base: readonly IAutoMovieResolvedPieces[] | null,
  body: number,
): boolean {
  return base !== null &&
    base.some((one) => one.body === body && one.attitude !== null);
}
