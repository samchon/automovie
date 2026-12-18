import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { DEG2RAD as DEGREE } from "../rotation/quaternion/DEG2RAD";
import { rotationVectorLog } from "../rotation/rotationVectorLog";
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
  const turn: IAutoMovieVector3 = rotationVectorLog(
    AutoMovieCoreQuaternion.multiply(
      to,
      AutoMovieCoreQuaternion.inverse(first),
    ),
  );
  const angle: number = AutoMovieCoreVector3.length(turn);
  if (angle === 0)
    return (): IDockingAttitude => ({
      rotation: AutoMovieCoreQuaternion.copy(first),
      angularVelocity: zero(),
    });
  const angleDegrees: number = angle / DEGREE;
  const rate: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    turn,
    6 * inverse,
  );
  const rotate: (angle: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(turn);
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
