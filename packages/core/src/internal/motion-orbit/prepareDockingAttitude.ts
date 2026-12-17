import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";
import { smoothstep } from "../unit-step/smoothstep";
import type { IDockingAttitude } from "./IDockingAttitude";
import { zero } from "./zero";

/** Prepare a rest-to-rest cubic along the shortest quaternion arc. */
export function prepareDockingAttitude(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
  inverse: number,
): (t: number) => IDockingAttitude {
  const first: IAutoMovieQuaternion = AutoMovieCoreQuaternion.copy(from);
  const delta: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    to,
    AutoMovieCoreQuaternion.inverse(first),
  );
  const sine: number = Math.hypot(delta.x, delta.y, delta.z);
  if (sine === 0)
    return (): IDockingAttitude => ({
      rotation: AutoMovieCoreQuaternion.copy(first),
      angularVelocity: zero(),
    });
  const sign: number = delta.w < 0 ? -1 : 1;
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    delta,
    sign / sine,
  );
  const angle: number = 2 * Math.atan2(sine, Math.abs(delta.w));
  const angleDegrees: number = angle / DEGREE;
  const rate: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    axis,
    6 * angle * inverse,
  );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  return (t: number): IDockingAttitude => {
    const u: number = t * inverse;
    return {
      rotation: AutoMovieCoreQuaternion.multiply(
        rotate(angleDegrees * smoothstep(u)),
        first,
      ),
      angularVelocity: AutoMovieCoreVector3.scale(rate, u * (1 - u)),
    };
  };
}
