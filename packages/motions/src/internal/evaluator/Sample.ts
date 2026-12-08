import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanEvaluated } from "./IHumanEvaluated";
import type { Near } from "./Near";

export type Sample = (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  channels?: readonly AutoMovieMotionHumanChannel[],
  beneath?: IAutoMovieMotionHumanPosture,
  near?: Near,
) => IHumanEvaluated;
