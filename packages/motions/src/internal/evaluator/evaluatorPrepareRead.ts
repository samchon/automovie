import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanEvaluator, AutoMovieMotionHumanChannel, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { preparePlantPreparedPosture } from "../prepared-track-sampling/preparePlantPreparedPosture";

import type { Sample } from "./Sample";
import { prepareEvaluation } from "./prepareEvaluation";
import type { IHumanEvaluated } from "./IHumanEvaluated";

/**
 * Read a prepared motion's posture at one second.
 */
export function evaluatorPrepareRead(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  channels?: readonly AutoMovieMotionHumanChannel[],
  beneath?: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const sample: Sample = prepareEvaluation(
    body,
    motion,
    false,
    motion.end === Infinity ? undefined : motion.end,
  );
  const plant: ReturnType<typeof preparePlantPreparedPosture> =
    preparePlantPreparedPosture(body);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    channels?: readonly AutoMovieMotionHumanChannel[],
    beneath?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const { posture, closed }: IHumanEvaluated = sample(
      t,
      inputs,
      channels,
      beneath,
    );
    return plant(posture, closed, true).posture;
  };
}
