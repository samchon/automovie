import type { IAutoMoviePatternPoint } from "@automovie/interface";

export function patternPolygonArea(
  polygon: readonly IAutoMoviePatternPoint[],
): number {
  let twice: number = 0;
  for (let index: number = 0; index < polygon.length; ++index) {
    const from: IAutoMoviePatternPoint = polygon[index]!;
    const to: IAutoMoviePatternPoint = polygon[(index + 1) % polygon.length]!;
    twice += from.u * to.v - to.u * from.v;
  }
  return Math.abs(twice) / 2;
}
