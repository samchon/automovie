import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { stepGait } from "../../step/stepGait";
import type { IMotionGaitFit } from "./IMotionGaitFit";
import { holdMotionGait } from "./holdMotionGait";

/** Fit the route once. Only an admitted host clock may request an extended stance. */
export function compileGaitFit(): (
  context: Parameters<typeof stepGait>[0],
  request: Parameters<typeof stepGait>[1],
) => IMotionGaitFit {
  return (
    context: Parameters<typeof stepGait>[0],
    request: Parameters<typeof stepGait>[1],
  ): IMotionGaitFit => {
    const gait: ReturnType<typeof stepGait> = stepGait(context, request);
    return {
      gait,
      hold(duration: number): IAutoMovieMotionHumanPreparedPart | undefined {
        return gait.value === null
          ? undefined
          : holdMotionGait(gait.value, duration);
      },
    };
  };
}
