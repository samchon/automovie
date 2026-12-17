import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import type { stepGait } from "../../step/stepGait";

/** The measured gait remains available when a different host clock extends its closing stance. */
export interface IMotionGaitFit {
  readonly gait: ReturnType<typeof stepGait>;
  hold(duration: number): IAutoMovieMotionHumanPreparedPart | undefined;
}
