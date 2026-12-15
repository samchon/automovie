import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";
import type { IAt } from "./IAt";
import { prepareFrame } from "./prepareFrame";

/**
 * Prepare a target's world frame.
 */
export function framePrepareTransform<Input = unknown>(
  scope: AutoMovieCoreMotionFrame.IScope<Input>,
  shape: IAutoMovieMotionFrameTarget.IEntity,
): (
  values: IAutoMovieMotionFrameTarget.IEntity,
) => IAt<IAutoMovieRigidTransform, Input> {
  const plan = prepareFrame(scope, shape);
  return (values) => plan.bind(values, "transform").at;
}
