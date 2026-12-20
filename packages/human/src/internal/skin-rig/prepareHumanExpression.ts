import {
  AutoMovieGeometryGazeAimOperations as Gaze,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMotionSample,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

interface IHumanExpression {
  sample: IAutoMovieMotionSample;
  weights: Map<string, number>;
}

// Human has dedicated viseme shapes. Match the motion reader's order while
// leaving helper follow and forward kinematics to the consumers that need them.
export function prepareHumanExpression(
  skeleton: IAutoMovieSkeleton,
  model: Pick<IAutoMovieCompilerMotion.IRig, "expressionJoints" | "visemeJoints" | "lookAt">,
): (sample: IAutoMovieMotionSample, speech?: IAutoMovieHumanVisemeWeights) => IHumanExpression {
  const { expressionJoints = [], visemeJoints = [], lookAt } = model;
  const channels: ReturnType<typeof Rig.prepareExpression> = Rig.prepareExpression({
    expressionJoints, visemeJoints, visemeTargets: true,
  });
  const add: ReturnType<typeof Rig.prepareAddJointMotions> = Rig.prepareAddJointMotions(
    skeleton, [...expressionJoints, ...visemeJoints],
  );
  const gaze: ReturnType<typeof Rig.prepareResolveLookAt> = Rig.prepareResolveLookAt(lookAt);
  return (input, speech): IHumanExpression => {
    const { expression } = input;
    const { weights, joints } = channels(expression, speech);
    const pose: IAutoMoviePose = add(input.pose, joints);
    const sample: IAutoMovieMotionSample = gaze(pose === input.pose ? input : { pose, expression });
    if (expression && sample.expression !== expression) {
      for (const name of Gaze.GAZE_CHANNELS) weights.delete(name);
      if (expression.preset !== sample.expression?.preset) weights.delete(expression.preset);
    }
    return { sample, weights };
  };
}
