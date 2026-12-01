import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Raise only a genuine fresh interpolation result with the original parabola.
 */
export function raiseHumanLegAnkle(
  ankle: IAutoMovieVector3,
  clearance: number,
  share: number,
): IAutoMovieVector3 {
  ankle.y = ankle.y + 4 * clearance * share * (1 - share);
  return ankle;
}
