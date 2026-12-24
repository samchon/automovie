import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { ILocked } from "./ILocked";

/** Give locked coordinates of a pose the value at which they stand, and no rate. */
export function standLocked(
  pose: IAutoMovieResolvedPose,
  locked: readonly ILocked[],
): IAutoMovieResolvedPose {
  if (locked.length === 0) return pose;
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: readonly ILocked[] = locked.filter(
        ({ body }) => body === one.body,
      );
      if (own.length === 0) return one;
      const values: Float64Array = one.values.slice();
      const rates: Float64Array | null = one.rates?.slice() ?? null;
      for (const { coordinate, value } of own) {
        values[coordinate] = value;
        if (rates !== null) rates[coordinate] = 0;
      }
      return { ...one, values, rates };
    }),
  };
}
