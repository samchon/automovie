import type { IAutoMovieConstructionSplitBand } from "@automovie/interface";

export function railAtConstructionSplitBand(
  side: IAutoMovieConstructionSplitBand.ISide,
  psi: number,
): number {
  return side.along === undefined ? side.station : side.along(psi);
}
