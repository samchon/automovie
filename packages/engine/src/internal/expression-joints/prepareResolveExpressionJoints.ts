import type {
  AutoMovieSkinJoint,
  IAutoMovieExpressionJoint,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieJointMotion,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { expressionChannelWeights } from "../expression-channels/expressionChannelWeights";
import { prepareAddJointMotions } from "../joint-motions/prepareAddJointMotions";
import { isSpeakingVisemes } from "./isSpeakingVisemes";

/**
 * Prepare the joint motions a model binds to expression channels and visemes,
 * resolved on a sampled pose before gaze, as RigLogic sums a joint's control
 * deltas.
 *
 * Each channel's weight is the one `expressionChannelWeights` gives the
 * morph targets: its own listed weight, else its preset's share of the
 * intensity, clamped to `[0, 1]`. Each binding moves its joint by that weight
 * times its motion, added to the pose's own articulation and the other
 * bindings on the joint, and the sum is clamped to the joint's constraint and
 * slide range. The expression is kept, so the channel still drives the morph
 * target of its name.
 *
 * While the model speaks, any viseme but `sil` weighing, the visemes own
 * every joint a viseme binding moves: those joints take each viseme binding
 * at its viseme's weight, clamped to `[0, 1]`, in place of their channel
 * bindings, and every other joint keeps its channels. `{ sil: 1 }` or no
 * visemes resolve the channels alone, as without viseme bindings.
 *
 * @param skeleton The model's skeleton, with the bones' ROM and the helpers.
 * @param bindings The model's `expressionJoints`.
 * @param visemeBindings The model's `visemeJoints`.
 * @returns The reader of a sample and the speaking visemes; the sample itself
 *   when no binding carries weight.
 */
export function prepareResolveExpressionJoints(
  skeleton: IAutoMovieSkeleton,
  bindings: readonly IAutoMovieExpressionJoint[],
  visemeBindings: readonly IAutoMovieVisemeJoint[] = [],
): (
  sample: IAutoMovieMotionSample,
  visemes?: IAutoMovieHumanVisemeWeights,
) => IAutoMovieMotionSample {
  if (bindings.length === 0 && visemeBindings.length === 0)
    return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => sample;
  const motions: IAutoMovieJointMotion[] = [...bindings, ...visemeBindings];
  const add: (pose: IAutoMoviePose, weights: readonly number[]) => IAutoMoviePose =
    prepareAddJointMotions(skeleton, motions);
  const owned: Set<AutoMovieSkinJoint> = new Set(
    visemeBindings.map((b: IAutoMovieVisemeJoint): AutoMovieSkinJoint => b.joint),
  );
  const weights: number[] = new Array<number>(motions.length).fill(0);

  return (
    sample: IAutoMovieMotionSample,
    visemes?: IAutoMovieHumanVisemeWeights,
  ): IAutoMovieMotionSample => {
    const speaking: boolean =
      visemes !== undefined && visemeBindings.length !== 0 && isSpeakingVisemes(visemes);
    if (sample.expression === null && !speaking) return sample;
    const channels: Map<string, number> = expressionChannelWeights(
      sample.expression,
    );
    for (let i: number = 0; i < bindings.length; ++i) {
      const binding: IAutoMovieExpressionJoint = bindings[i]!;
      weights[i] =
        speaking && owned.has(binding.joint)
          ? 0
          : (channels.get(binding.channel) ?? 0);
    }
    for (let i: number = 0; i < visemeBindings.length; ++i)
      weights[bindings.length + i] = speaking
        ? Math.max(0, Math.min(1, visemes![visemeBindings[i]!.viseme] ?? 0))
        : 0;
    const pose: IAutoMoviePose = add(sample.pose, weights);
    return pose === sample.pose ? sample : { pose, expression: sample.expression };
  };
}
