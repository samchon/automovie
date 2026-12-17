import type {
  IAutoMovieAngleRange,
  IAutoMovieJointSpherical,
  IAutoMovieModelJointBall,
  IAutoMovieQuaternion,
  IAutoMovieSweepFrame,
} from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { normalizeSurfaceFrame } from "../surface-placement/normalizeSurfaceFrame";
import { UP } from "../vectors/vector3/UP";
import { limitModelBall } from "./limitModelBall";

/**
 * A ball joint's axes in its own frame and its ranges.
 *
 * Follows `BallJoint` of build123d `fce780c8c0` (`src/build123d/joints.py`):
 * three angle ranges about the axes of a reference plane, each the whole circle
 * when none is stated. The plane's X is made square to the bone, as
 * `Plane.__init__` (`src/build123d/geometry.py`) makes `x_dir` square to
 * `z_dir`.
 *
 * @param rotation The joint's frame at rest in the model.
 * @param above That of the ball joint it rides, or `null`.
 * @throws {Error} If the lateral direction runs along the bone, or a measured
 *   limit cannot be read, {@link limitModelBall}.
 */
export function createModelBall(
  joint: IAutoMovieModelJointBall,
  rotation: IAutoMovieQuaternion,
  above: IAutoMovieQuaternion | null,
): IAutoMovieJointSpherical {
  const { lateral, flexion, abduction, twist } = joint;
  const frame: IAutoMovieSweepFrame = normalizeSurfaceFrame({
    origin: { x: 0, y: 0, z: 0 },
    normal: UP,
    forward: rotateVector(inverse(rotation), lateral),
  });
  return {
    type: "spherical",
    axes: {
      flexion: frame.x,
      abduction: { x: -frame.y.x, y: -frame.y.y, z: -frame.y.z },
      twist: { ...UP },
    },
    limit:
      flexion === undefined && abduction === undefined && twist === undefined
        ? { type: "free" }
        : {
            type: "clinical",
            constraint: {
              flexion:
                flexion !== undefined && "type" in flexion
                  ? limitModelBall(
                      flexion,
                      lateral,
                      rotateVector(rotation, UP),
                      above === null ? null : rotateVector(above, UP),
                    )
                  : range(flexion),
              abduction: range(abduction),
              twist: range(twist),
            },
          },
  };
}

function range(
  stated: Readonly<IAutoMovieAngleRange> | undefined,
): IAutoMovieAngleRange {
  return stated === undefined ? { min: -180, max: 180 } : { ...stated };
}
