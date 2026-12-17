import type {
  IAutoMovieMotionFlightReader,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import type { IFlightLaunch } from "./IFlightLaunch";

/** Place an elapsed leg on the film clock while preserving both endpoint rates. */
export function projectFlightLaunch(
  leg: IFlightLaunch,
): IAutoMovieMotionFlightReader {
  const start: number = leg.placement.offset;
  const end: number = leg.closing;
  return {
    interval: { start, end },
    at(time: number): IAutoMovieProjectileState {
      if (time < start) return leg.at(-1);
      if (time > end) return leg.at(Infinity);
      return leg.at(time === end ? leg.interval.end : time - start);
    },
  };
}
