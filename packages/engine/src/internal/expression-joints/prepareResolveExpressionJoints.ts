import type {
  IAutoMovieExpressionJoint,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { expressionChannelWeights } from "../expression-channels/expressionChannelWeights";
import { prepareAddJointMotions } from "../joint-motions/prepareAddJointMotions";

/**
 * Prepare the joint motions a model binds to expression channels, resolved on
 * a sampled pose before gaze, as RigLogic sums a joint's control deltas.
 *
 * Each channel's weight is the one `expressionChannelWeights` gives the
 * morph targets: its own listed weight, else its preset's share of the
 * intensity, clamped to `[0, 1]`. Each binding moves its joint by that weight
 * times its motion, added to the pose's own articulation and the other
 * bindings on the joint, and the sum is clamped to the joint's constraint and
 * slide range. The expression is kept, so the channel still drives the morph
 * target of its name.
 *
 * @param skeleton The model's skeleton, with the bones' ROM and the helpers.
 * @param bindings The model's `expressionJoints`.
 * @returns The reader of a sample; the sample itself when it has no
 *   expression or no bound channel carries weight.
 */
export function prepareResolveExpressionJoints(
  skeleton: IAutoMovieSkeleton,
  bindings: readonly IAutoMovieExpressionJoint[],
): (sample: IAutoMovieMotionSample) => IAutoMovieMotionSample {
  if (bindings.length === 0)
    return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => sample;
  const add: (pose: IAutoMoviePose, weights: readonly number[]) => IAutoMoviePose =
    prepareAddJointMotions(skeleton, bindings);
  const weights: number[] = new Array<number>(bindings.length).fill(0);

  return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => {
    if (sample.expression === null) return sample;
    const channels: Map<string, number> = expressionChannelWeights(
      sample.expression,
    );
    for (let i: number = 0; i < bindings.length; ++i)
      weights[i] = channels.get(bindings[i]!.channel) ?? 0;
    const pose: IAutoMoviePose = add(sample.pose, weights);
    return pose === sample.pose ? sample : { pose, expression: sample.expression };
  };
}
