import type { IAutoMovieMotionLegged as Legged } from "@automovie/interface";

import type { IStrideClock } from "./IStrideClock";
import { strideCycle } from "./strideCycle";

export function publishFootfalls(clock: IStrideClock): Legged.IPlan {
  const { strides, stances, instants } = clock;
  return {
    ...structuredClone({ strides, stances, instants }),
    cycle: strideCycle(clock),
  };
}
