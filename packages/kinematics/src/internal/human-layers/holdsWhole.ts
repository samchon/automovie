import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Whether a layer's window holds a movement whole. A movement may run over an
 * edge of the film itself, where nobody sees it cut.
 */
export function holdsWhole(
  window: IAutoMovieMotionInterval,
  film: IAutoMovieMotionInterval,
  movement: IAutoMovieMotionInterval,
): boolean {
  return (movement.start >= window.start || window.start <= film.start) &&
    (movement.end <= window.end || window.end >= film.end);
}
