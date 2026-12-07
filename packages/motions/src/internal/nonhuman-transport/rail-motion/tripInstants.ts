import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

/** Name the two standing stops of a rail trip. */
export function tripInstants(
  start: number,
  end: number,
): IAutoMovieMotionEntityPlan.IInstant[] {
  return [
    { name: "depart", time: start },
    { name: "arrive", time: end },
  ];
}
