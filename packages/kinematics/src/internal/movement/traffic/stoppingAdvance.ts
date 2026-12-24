import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";

export function stoppingAdvance(
  gap: number,
  dt: number,
  braking: number,
): number {
  return gap <= Tolerance.FILM_REFINEMENT
    ? 0
    : Math.min(gap, Math.sqrt(2 * braking * gap) * dt);
}
