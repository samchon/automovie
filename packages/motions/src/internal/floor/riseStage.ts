import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import type { IRiseStage } from "./IRiseStage";

/** Time each rise stage on its own variation key. */
export function riseStage(
  stage: IAutoMovieMotionHumanBase.RiseStage,
  event: string,
  duration: number,
): IRiseStage {
  return {
    stage,
    event,
    length: {
      type: "range",
      range: {
        key: `getUp.${stage}`,
        novice: duration,
        elite: duration,
        unit: "s",
        source: {
          type: "provisional",
          missing:
            "each stance's share of a rise from the floor (the whole is Ulbrich et al. 2000's 2.6 s for young adults), and its spread across skill and trials",
        },
        axis: "timing",
        scatter: [0.12, 0.05],
      },
    },
  };
}
