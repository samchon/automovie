import type { IAutoMovieMotionHumanEvaluator, AutoMovieMotionHumanChannel, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Near } from "./Near";
import type { IHumanEvaluated } from "./IHumanEvaluated";

export type Sample = (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  channels?: readonly AutoMovieMotionHumanChannel[],
  beneath?: IAutoMovieMotionHumanPosture,
  near?: Near,
) => IHumanEvaluated;
