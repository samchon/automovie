import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";
import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "../motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP";
import type { IAt } from "./IAt";
import { STILL } from "./STILL";
import { copySample } from "./copySample";
import { copyTransform } from "./copyTransform";
import { prepareDifference } from "./prepareDifference";
import { prepareFrame } from "./prepareFrame";

/**
 * Prepare a target's world frame with its velocity, angular velocity and
 * acceleration.
 */
export function framePrepareSample<Input = unknown>(
  scope: AutoMovieCoreMotionFrame.IScope<Input>,
  shape: IAutoMovieMotionFrameTarget.IEntity,
): (
  values:
    | IAutoMovieMotionFrameTarget.IEntity
    | IAt<IAutoMovieMotionFrameTarget.IEntity, Input>,
) => IAt<IAutoMovieMotionFrameSample, Input> {
  const plan = prepareFrame(scope, shape);
  const step: number = MOTION_TRAJECTORY_INTEGRATION_STEP;
  const difference = prepareDifference(step);
  return (values): IAt<IAutoMovieMotionFrameSample, Input> => {
    if (typeof values === "function")
      return (t, input) => {
      const center = plan.bind(values(t, input), "center");
      const before = t - step;
      const after = t + step;
      return difference(
        copyTransform(
          center.neighbor!(values(before, input)).at(before, input),
        ),
        copyTransform(center.at(t, input)),
        center.neighbor!(values(after, input)).at(after, input),
      );
    };

    const fixed = plan.bind(values, "sample");
    if (plan.still)
      return (t, input) => ({
        transform: copyTransform(fixed.at(t, input)),
        velocity: AutoMovieCoreVector3.copy(STILL),
        angularVelocity: AutoMovieCoreVector3.copy(STILL),
        acceleration: AutoMovieCoreVector3.copy(STILL),
      });
    return (t, input) => {
      const sample = fixed.rate?.(t, input);
      return sample !== undefined && sample !== null
        ? copySample(sample)
        : difference(
            copyTransform(fixed.at(t - step, input)),
            copyTransform(fixed.at(t, input)),
            fixed.at(t + step, input),
          );
    };
  };
}
