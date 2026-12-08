import { AutoMovieEngineViewSection } from "@automovie/engine";

/** Preserve the existing bounded Lame-diagonal to conic-shoulder convention. */
export function humanHeadMassProfileShoulder(n: number): number {
  return Math.max(
    AutoMovieEngineViewSection.ELLIPSE / 4,
    Math.min(0.95, 2 ** (1 - 1 / n) - 1),
  );
}
