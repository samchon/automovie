import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { quaternionFromBasis } from "../../math/internal/quaternionFromBasis";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEngineMotionAttitude } from "../AutoMovieEngineMotionAttitude";
import type { IAutoMovieEnginePrepared } from "../IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import { refuseKernel } from "./refuseKernel";

/*
 * The attitude whose up axis carries the body's acceleration against gravity
 * (Mellinger and Kumar 2011, section III, equations 6 to 8): up along the
 * specific force, and the nose as near its asked direction as that leaves.
 */
export function coordinatedAttitude(
  props: AutoMovieEngineMotionAttitude.ICoordinated,
):
  | IAutoMovieEnginePrepared<AutoMovieEngineMotionAttitude.ICoordinatedResult>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionAttitude.CoordinatedRefusal> {
  const gravity: IAutoMovieVector3 =
    props.gravity ?? AutoMovieEngineGravity.DOWN;
  const weight: number = AutoMovieEngineVector3.length(gravity);
  const force: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.acceleration,
    gravity,
  );
  const size: number = AutoMovieEngineVector3.length(force);
  // A difference no larger than the rounding of its operands has no direction.
  if (
    !(
      size >
      Number.EPSILON *
        Math.max(weight, AutoMovieEngineVector3.length(props.acceleration))
    )
  )
    return refuseKernel(
      "freefall",
      "acceleration",
      size,
      "Keep the attitude before the fall: in free fall no force sets one.",
    );
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(force, 1 / size);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    up,
    AutoMovieEngineVector3.normalize(props.forward),
  );
  const sine: number = AutoMovieEngineVector3.length(across);
  if (!(sine > Number.EPSILON))
    return refuseKernel(
      "forward",
      "forward",
      sine,
      "Give a nose direction off the carrying force's line.",
    );
  const left: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    across,
    1 / sine,
  );
  const nose: IAutoMovieVector3 = AutoMovieEngineVector3.cross(left, up);
  const against: IAutoMovieVector3 =
    weight === 0 ? up : AutoMovieEngineVector3.scale(gravity, -1 / weight);
  // The bank is read between the body's left and the level left, both square
  // to the nose: turning left lowers the body's left side.
  const level: IAutoMovieVector3 = AutoMovieEngineVector3.cross(against, nose);
  return {
    success: true,
    value: {
      rotation: quaternionFromBasis(left, up, nose),
      tilt:
        Math.atan2(
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.cross(against, up),
          ),
          AutoMovieEngineVector3.dot(against, up),
        ) / AutoMovieEngineQuaternion.DEG2RAD,
      bank:
        AutoMovieEngineVector3.length(level) > Number.EPSILON
          ? Math.atan2(
              AutoMovieEngineVector3.dot(up, level),
              AutoMovieEngineVector3.dot(left, level),
            ) / AutoMovieEngineQuaternion.DEG2RAD
          : 0,
      load: size / weight,
    },
  };
}
