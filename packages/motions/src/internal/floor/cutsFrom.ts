import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

/** Any action may take over from the instant to the end. */
export function cutsFrom(instant: string): IAutoMovieMotionHumanPreparedCuts {
  return {
    any: [{ window: { start: instant, end: 1 }, kind: "inertialize", entry: 0 }],
  };
}
