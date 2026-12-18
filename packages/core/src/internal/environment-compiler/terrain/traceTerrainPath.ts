import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainPathRun } from "./ITerrainPathRun";

/** Read the directions, lengths and turns of a centre line. */
export function traceTerrainPath(
  points: readonly IAutoMovieVector3[],
): ITerrainPathRun {
  const lengths: number[] = [];
  const directions: IAutoMoviePlanarPoint[] = [];
  for (let i: number = 0; i + 1 < points.length; ++i) {
    const x: number = points[i + 1]!.x - points[i]!.x;
    const y: number = points[i + 1]!.z - points[i]!.z;
    const length: number = Math.hypot(x, y);
    lengths.push(length);
    directions.push({ x: x / length, y: y / length });
  }
  return {
    points,
    directions,
    lengths,
    turns: points.map((_: IAutoMovieVector3, i: number): number => {
      const from: IAutoMoviePlanarPoint | undefined = directions[i - 1];
      const to: IAutoMoviePlanarPoint | undefined = directions[i];
      if (from === undefined || to === undefined) return 0;
      const sine: number = from.x * to.y - from.y * to.x;
      const open: number = 1 + from.x * to.x + from.y * to.y;
      return open > 0 ? sine / open : Infinity;
    }),
  };
}
