import { AutoMovieGeometryMath, AutoMovieGeometryViewSection } from "@automovie/geometry";
/** Preserve the existing bounded Lame-diagonal to conic-shoulder convention. */
export function humanHeadMassProfileShoulder(n: number): number {
  return Math.max(
    AutoMovieGeometryViewSection.ELLIPSE / 4,
    Math.min(0.95, AutoMovieGeometryMath.pow(2, 1 - 1 / n) - 1),
  );
}
