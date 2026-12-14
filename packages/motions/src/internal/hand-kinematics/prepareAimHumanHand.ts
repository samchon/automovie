import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand's world rotation turned by the least rotation that points one of its
 * digits straight at the world's up or down: the digit's own direction
 * (`digit`) carried by the rotation is turned onto the vertical about their
 * common normal, so the hand keeps as much of its attitude as the aim
 * allows.
 * Parameter digit: The digit's own direction in the hand's rest frame (`digit`).
 * Parameter toward: Up or down.
 * Returns: The reader of the turned rotation at the hand's world rotation from
 * rest.
 */
export function prepareAimHumanHand(
  digit: IAutoMovieVector3,
  toward: AimToward,
): (rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
  const to: IAutoMovieVector3 = { x: 0, y: toward === "up" ? 1 : -1, z: 0 };
  return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    const from: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(rotation, digit),
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(from, to);
    const cos: number = Math.max(
      -1,
      Math.min(1, AutoMovieCoreVector3.dot(from, to)),
    );
    const arc: IAutoMovieQuaternion =
    AutoMovieCoreVector3.length(axis) > 1e-9
      ? AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
          (Math.atan2(AutoMovieCoreVector3.length(axis), cos) * 180) /
            Math.PI,
        )
      : cos > 0
        ? AutoMovieCoreQuaternion.identity()
        : AutoMovieCoreQuaternion.prepareAxisAngle(
            AutoMovieCoreVector3.cross(
              from,
              Math.abs(from.x) < 0.9
                ? { x: 1, y: 0, z: 0 }
                : { x: 0, y: 0, z: 1 },
            ),
          )(180);
    return AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(arc, rotation),
    );
  };
}

/**
 * The alternatives of `AimToward`'s site.
 */
type AimToward = "up" | "down";
