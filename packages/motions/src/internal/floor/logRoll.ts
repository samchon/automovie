import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { compileFloorLogRoll } from "./compileFloorLogRoll";

/** Roll a lying performer toward the chosen side and cut after settling. */
export function logRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLogRoll>,
): ReturnType<typeof compileFloorLogRoll> {
  return compileFloorLogRoll(context, context.params, {
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return {
        any: [
          {
            window: { start: "settled", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
      };
    },
  });
}
