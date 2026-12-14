import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * Prepare one axis for its interval: null rest stays null, an immobile axis (no
 * interval) goes to neutral.
 */
export function prepareClampAxis(
  allowed: IAutoMovieAngleRange | null,
): (angle: number | null) => number | null {
  // immobile axis: forced back to neutral
  if (allowed === null)
    return (angle: number | null): number | null =>
      angle === null ? null : 0;
  return (angle: number | null): number | null =>
    angle === null
      ? null
      : angle < allowed.min
        ? allowed.min
        : angle > allowed.max
          ? allowed.max
          : angle;
}
