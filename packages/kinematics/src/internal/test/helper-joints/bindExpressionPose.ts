import {
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  IAutoMovieExpressionJoint,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMotionSample,
  IAutoMovieSkeleton,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

/** Exercise the expression stage before helper follow and lid closure. */
export function bindExpressionPose(
  skeleton: IAutoMovieSkeleton,
  expressionJoints: readonly IAutoMovieExpressionJoint[],
  visemeJoints: readonly IAutoMovieVisemeJoint[] = [],
): (sample: IAutoMovieMotionSample, visemes?: IAutoMovieHumanVisemeWeights) => IAutoMovieMotionSample {
  const channels = Rig.prepareExpression({ expressionJoints, visemeJoints }, Channels.HUMAN_FACE_SHAPES);
  const add = Rig.prepareAddJointMotions(skeleton, [...expressionJoints, ...visemeJoints]);
  return ({ pose, expression }, visemes) => ({ pose: add(pose, channels(expression, visemes).joints), expression });
}
