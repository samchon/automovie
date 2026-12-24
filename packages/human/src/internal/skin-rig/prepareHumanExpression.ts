import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryGazeAimOperations as Gaze,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieArkitChannel,
  AutoMovieFacialControlChannel,
  IAutoMovieExpressionJoint,
  IAutoMovieModel,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Prepare the reading of a sample's expression as weights of shapes and turns of joints.
 *
 * A channel past ARKit's 52 that moves a joint of this face is one it shows itself.
 * Every other one plays on its neighbours. Helper follow and forward kinematics
 * stay with the consumers that need them.
 */
export function prepareHumanExpression(
  skeleton: IAutoMovieSkeleton,
  { expressionJoints = [], lookAt }: Pick<IAutoMovieModel, "expressionJoints" | "lookAt">,
): (sample: IAutoMovieMotionSample) => IHumanExpression {
  const facialChannels: AutoMovieFacialControlChannel[] = [...new Set(
    expressionJoints.map(({ channel }: IAutoMovieExpressionJoint): AutoMovieFacialControlChannel => channel),
  )].filter((channel: AutoMovieFacialControlChannel): boolean =>
    !AutoMovieGeometryArkitChannels.has(channel as AutoMovieArkitChannel));
  const channels: ReturnType<typeof Rig.prepareExpression> = Rig.prepareExpression(
    { expressionJoints, facialChannels },
    Channels.HUMAN_FACE_SHAPES,
  );
  const add: ReturnType<typeof Rig.prepareAddJointMotions> = Rig.prepareAddJointMotions(
    skeleton,
    expressionJoints,
  );
  const gaze: ReturnType<typeof Rig.prepareResolveLookAt> = Rig.prepareResolveLookAt(
    lookAt,
  );
  return (input: IAutoMovieMotionSample): IHumanExpression => {
    const { expression } = input;
    const { weights, joints } = channels(expression);
    const pose: IAutoMoviePose = add(input.pose, joints);
    const sample: IAutoMovieMotionSample = gaze(
      pose === input.pose ? input : { pose, expression },
    );
    Gaze.dropGazeWeights(weights, expression, sample.expression);
    return { sample, weights };
  };
}

interface IHumanExpression {
  sample: IAutoMovieMotionSample;
  weights: Map<string, number>;
}
