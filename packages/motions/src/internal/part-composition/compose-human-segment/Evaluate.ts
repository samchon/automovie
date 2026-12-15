import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
} from "@automovie/interface";

import type { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";

/**
 * Evaluates a motion at a film second.
 */
export type Evaluate = (
  t: number,
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  near: IAutoMovieMotionHumanComposed.INear | undefined,
) => ReturnType<
  ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample>
>;
