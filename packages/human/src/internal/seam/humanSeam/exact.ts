import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

export function exact(
  scale: number,
): IAutoMovieHumanSeamConstruction.ITolerance {
  return { gap: 1e-9 * scale, angle: 1e-9, curvature: 1e-9 / scale };
}
