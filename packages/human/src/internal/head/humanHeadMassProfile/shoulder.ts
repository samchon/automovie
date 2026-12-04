import { AutoMovieEngineViewSection } from "@automovie/engine";

export function shoulder(n: number): number {
  return Math.max(
    AutoMovieEngineViewSection.ELLIPSE / 4,
    Math.min(0.95, 2 ** (1 - 1 / n) - 1),
  );
}
