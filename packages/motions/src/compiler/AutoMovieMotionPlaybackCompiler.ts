import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { Sample } from "../internal/evaluator/Sample";
import { evaluatorPrepareRead } from "../internal/evaluator/evaluatorPrepareRead";
import { evaluatorPrepareSample } from "../internal/evaluator/evaluatorPrepareSample";

/** Prepare the readers that play a prepared motion back at film time. */
export namespace AutoMovieMotionPlaybackCompiler {
  /**
   * Prepare the posture reader of a prepared motion on the body it was
   * prepared for.
   *
   * @param body The body the motion was prepared for.
   * @param motion The prepared motion.
   * @returns The reader of the posture at an action-local second, from the
   *   inputs, the channels to read and the posture beneath.
   */
  export function prepareRead(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
  ): (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    channels?: readonly AutoMovieMotionHumanChannel[],
    beneath?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture {
    return evaluatorPrepareRead(body, motion);
  }

  /**
   * Prepare the track sampler of a prepared motion on the body it was
   * prepared for.
   *
   * @param body The body the motion was prepared for.
   * @param motion The prepared motion.
   * @param still Whether later tracks leave the goals unchanged, so eligible
   *   leg fits can be reused.
   * @returns The sampler.
   */
  export function prepareSample(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanPrepared,
    still: boolean,
  ): Sample {
    return evaluatorPrepareSample(body, motion, still);
  }
}
