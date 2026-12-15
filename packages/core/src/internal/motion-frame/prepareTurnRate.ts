import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { STILL } from "./STILL";

/**
 * The angular velocity carrying `from` to `to` over `span` seconds: the axis
 * and angle of `to · from⁻¹`, scalar part made non-negative so the angle is
 * the shorter of the two ways round.
 */
export function prepareTurnRate(
  span: number,
): (from: IAutoMovieQuaternion, to: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ): IAutoMovieVector3 => {
    const delta: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      to,
      AutoMovieCoreQuaternion.inverse(from),
    );
    const sign: number = delta.w < 0 ? -1 : 1;
    const vector: IAutoMovieVector3 = {
      x: delta.x * sign,
      y: delta.y * sign,
      z: delta.z * sign,
    };
    const sine: number = AutoMovieCoreVector3.length(vector);
    if (sine === 0) return AutoMovieCoreVector3.copy(STILL);
    const angle: number = 2 * Math.atan2(sine, delta.w * sign);
    return AutoMovieCoreVector3.scale(vector, angle / (sine * span));
  };
}
