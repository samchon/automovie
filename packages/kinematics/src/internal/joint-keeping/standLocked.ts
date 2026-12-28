import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { ILocked } from "./ILocked";

/** Give locked coordinates of a pose the value at which they stand, and no rate. */
export function standLocked(
  pose: IAutoMovieResolvedPose,
  locked: readonly ILocked[],
): IAutoMovieResolvedPose {
  if (locked.length === 0) return pose;
  const byBody: Map<number, ILocked[]> = new Map();
  for (let i: number = 0; i < locked.length; ++i) {
    const lock: ILocked = locked[i]!;
    let list: ILocked[] | undefined = byBody.get(lock.body);
    if (list === undefined) {
      list = [];
      byBody.set(lock.body, list);
    }
    list.push(lock);
  }
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: readonly ILocked[] | undefined = byBody.get(one.body);
      if (own === undefined) return one;
      const values: Float64Array = one.values.slice();
      const rates: Float64Array | null = one.rates?.slice() ?? null;
      for (let i: number = 0; i < own.length; ++i) {
        const { coordinate, value } = own[i]!;
        values[coordinate] = value;
        if (rates !== null) rates[coordinate] = 0;
      }
      return { ...one, values, rates };
    }),
  };
}
