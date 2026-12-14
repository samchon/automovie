import { AutoMovieCoreMath, AutoMovieCoreViewSection } from "@automovie/core";

/** Preserve the existing bounded Lame-diagonal to conic-shoulder convention. */
export function humanHeadMassProfileShoulder(n: number): number {
  return Math.max(
    AutoMovieCoreViewSection.ELLIPSE / 4,
    Math.min(0.95, AutoMovieCoreMath.pow(2, 1 - 1 / n) - 1),
  );
}
