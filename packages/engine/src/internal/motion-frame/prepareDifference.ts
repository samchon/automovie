import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareTurnRate } from "./prepareTurnRate";

/**
 * Central differences of the pure transform. The quaternion difference is the
 * world-frame turn from the earlier to the later sample; flipping the later
 * quaternion onto the earlier's hemisphere keeps the turn under half a
 * revolution, which holds for any frame turning slower than pi / (2 STEP)
 * radians per second.
 */
export function prepareDifference(
  step: number,
): (
  before: IAutoMovieRigidTransform,
  here: IAutoMovieRigidTransform,
  after: IAutoMovieRigidTransform,
) => IAutoMovieMotionFrameSample {
  const perSpan: number = 1 / (2 * step);
  const perSquare: number = 1 / (step * step);
  const turnRate: (
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = prepareTurnRate(2 * step);
  return (
    before: IAutoMovieRigidTransform,
    here: IAutoMovieRigidTransform,
    after: IAutoMovieRigidTransform,
  ): IAutoMovieMotionFrameSample => ({
    transform: here,
    velocity: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(after.position, before.position),
      perSpan,
    ),
    angularVelocity: turnRate(before.rotation, after.rotation),
    acceleration: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(after.position, here.position),
        AutoMovieEngineVector3.subtract(before.position, here.position),
      ),
      perSquare,
    ),
  });
}
