import type {
  IAutoMovieCreateCompiledSlotSummary,
  IAutoMoviePlacementSummary,
  IAutoMovieVector3,
} from "@automovie/interface";

export function createCompiledSlotSummary(): IAutoMovieCreateCompiledSlotSummary.IResult {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  const centroid: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let seen: number = 0;
  return {
    add: ({ x, y, z }: IAutoMovieVector3): void => {
      min.x = Math.min(min.x, x);
      min.y = Math.min(min.y, y);
      min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x);
      max.y = Math.max(max.y, y);
      max.z = Math.max(max.z, z);
      ++seen;
      const held: number = (seen - 1) / seen;
      centroid.x = include(centroid.x, x, held, seen);
      centroid.y = include(centroid.y, y, held, seen);
      centroid.z = include(centroid.z, z, held, seen);
    },
    finish: (): IAutoMoviePlacementSummary => ({
      bounds: { min, max },
      centroid,
    }),
  };
}

/** The mean stays inside its endpoints, even at the binary64 range limit. */
function include(previous: number, value: number, held: number, count: number): number {
  if (previous === value) return value;
  const next: number = previous * held + value / count;
  // Only same-sign endpoints can overflow this weighted sum.
  return Math.abs(next) === Infinity ? previous + (value - previous) / count : next;
}
