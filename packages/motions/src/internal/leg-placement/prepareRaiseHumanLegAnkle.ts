import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Raise an interpolated ankle with the original parabola.
 */
export function prepareRaiseHumanLegAnkle(
  clearance: number,
): (ankle: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 {
  const rise: number = 4 * clearance;
  return (ankle: IAutoMovieVector3, ratio: number): IAutoMovieVector3 => ({
    ...ankle,
    y: ankle.y + rise * ratio * (1 - ratio),
  });
}
