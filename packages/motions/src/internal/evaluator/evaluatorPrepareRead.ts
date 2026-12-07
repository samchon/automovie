import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { preparePlantPreparedPosture } from "../prepared-track-sampling/preparePlantPreparedPosture";
import type { IHumanEvaluated } from "./IHumanEvaluated";
import type { Sample } from "./Sample";
import { prepareEvaluation } from "./prepareEvaluation";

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
