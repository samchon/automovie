import type { IAutoMovieFilmView } from "@automovie/interface";

/**
 * Metres that one pixel covers at a depth, across the line of sight.
 *
 * It is the pinhole camera alone: a lens of focal length `f` over a sensor of height `h` that
 * draws `H` lines gives `depth * h / (f * H)`.
 *
 * @param height Lines of the picture.
 * @param depth Axial depth in metres.
 */
export function pixelSize(
  { projection: { top, bottom, near } }: { readonly projection: Pick<IAutoMovieFilmView.IProjection, "top" | "bottom" | "near"> },
  height: number,
  depth: number,
): number {
  return (depth * (top - bottom)) / (near * height);
}
