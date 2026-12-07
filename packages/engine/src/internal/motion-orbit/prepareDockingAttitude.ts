import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";
import type { IDockingAttitude } from "./IDockingAttitude";
import { zero } from "./zero";

/** Prepare a rest-to-rest cubic along the shortest quaternion arc. */
export function prepareDockingAttitude(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  inverse: number,
): (t: number) => IDockingAttitude {
  const first: IAutoMovieQuaternion = AutoMovieEngineQuaternion.copy(from);
  const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    to,
    AutoMovieEngineQuaternion.inverse(first),
  );
  const sine: number = Math.hypot(delta.x, delta.y, delta.z);
  if (sine === 0)
    return (): IDockingAttitude => ({
      rotation: AutoMovieEngineQuaternion.copy(first),
      angularVelocity: zero(),
    });
  const sign: number = delta.w < 0 ? -1 : 1;
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    delta,
    sign / sine,
  );
  const angle: number = 2 * Math.atan2(sine, Math.abs(delta.w));
  const angleDegrees: number = angle / DEGREE;
  const rate: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    6 * angle * inverse,
  );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  return (t: number): IDockingAttitude => {
    const u: number = t * inverse;
    return {
      rotation: AutoMovieEngineQuaternion.multiply(
        rotate(angleDegrees * u * u * (3 - 2 * u)),
        first,
      ),
      angularVelocity: AutoMovieEngineVector3.scale(rate, u * (1 - u)),
    };
  };
}
