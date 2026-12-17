import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { rotationVectorLog } from "../rotation/rotationVectorLog";

/**
 * The angular velocity carrying `from` to `to` over `span` seconds: the
 * rotation vector of `to · from⁻¹`, the shorter of the two ways round.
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
    return AutoMovieCoreVector3.scale(rotationVectorLog(delta), 1 / span);
  };
}
