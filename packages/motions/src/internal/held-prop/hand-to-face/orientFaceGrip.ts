import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AIM_ROLL_SINE } from "../../reference-frames/AIM_ROLL_SINE";
import { squareHumanFrameVector } from "../../reference-frames/squareHumanFrameVector";

/**
 * Keep the grip socket nearest its fitted place while aiming about the pivot.
 *
 * The socket moves on a circle normal to the aim. Its closest point has the
 * same projected bearing as the original socket. As in ozz-animation
 * 744eb9d9, IKAimJob::Run (Guillaume Blanc, MIT), use that bearing as a
 * pole. The arm planner can still roll about the aim for clearance.
 *
 * @param initial Wrist rotation of the fitted face grasp.
 * @param anchor Grip socket to pivot in wrist coordinates, metres.
 * @param sight Unit direction from pivot to ray hit in wrist coordinates.
 * @param toward Unit direction from pivot to target in world coordinates.
 */
export function orientFaceGrip(
  initial: IAutoMovieQuaternion,
  anchor: IAutoMovieVector3,
  sight: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const local: IAutoMovieVector3 = squareHumanFrameVector(anchor, sight);
  const world: IAutoMovieVector3 = squareHumanFrameVector(
    AutoMovieCoreQuaternion.rotateVector(initial, anchor),
    toward,
  );
  const threshold: number = AIM_ROLL_SINE * AutoMovieCoreVector3.length(anchor);
  const localRadius: number = AutoMovieCoreVector3.length(local);
  const worldRadius: number = AutoMovieCoreVector3.length(world);
  // An axial socket or reference leaves the roll unconstrained.
  if (localRadius <= threshold || worldRadius <= threshold)
    return AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreMath.rotationBetween(
          AutoMovieCoreQuaternion.rotateVector(initial, sight),
          toward,
        ),
        initial,
      ),
    );
  const from: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    local,
    1 / localRadius,
  );
  const to: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    world,
    1 / worldRadius,
  );
  return AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreMath.quaternionFromBasis(
        AutoMovieCoreVector3.cross(toward, to),
        toward,
        to,
      ),
      AutoMovieCoreQuaternion.inverse(
        AutoMovieCoreMath.quaternionFromBasis(
          AutoMovieCoreVector3.cross(sight, from),
          sight,
          from,
        ),
      ),
    ),
  );
}
