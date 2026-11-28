import {
  type IAutoMovieFootprintRing,
  type IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Prepare a borrowed world ring and its owned XZ projection for repeated
 * footprint queries.
 */
export function footprintRing(
  points: readonly IAutoMovieVector3[],
): IAutoMovieFootprintRing {
  const plan: IAutoMoviePlanarPoint[] = points.map(
    (point: IAutoMovieVector3): IAutoMoviePlanarPoint => ({
      x: point.x,
      y: point.z,
    }),
  );
  // Not `AutoMovieEnginePlanarArea`: that sum is translated to the first
  // corner and rounds differently. The exact zero and sign of this untranslated
  // shoelace decide whether a ring covers anything and which way it winds, so
  // a near-degenerate ring would change coverage.
  let doubleArea: number = 0;
  for (let index: number = 0; index < plan.length; ++index) {
    const current: IAutoMoviePlanarPoint = plan[index]!;
    const next: IAutoMoviePlanarPoint = plan[(index + 1) % plan.length]!;
    doubleArea += current.x * next.y - next.x * current.y;
  }
  return { points, plan, doubleArea };
}
