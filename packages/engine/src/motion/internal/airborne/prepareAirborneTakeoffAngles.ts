import type {
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AirborneTakeoffAnglesData } from "./internal/AirborneTakeoffAnglesData";

/*
 * The shooting attitude angles from an already inverted reference frame.
 *
 * For M = into q = Rx(phi) Rz(theta) Ry(psi), the long axis gives tilt and
 * somersault. Turning the lateral axis back through Rx(phi) Rz(theta) gives
 * twist. Somersault and twist are principal angles; tilt lies in [-pi/2, pi/2].
 * This is the existing takeoff chart, with its original clamped asin and its
 * Euler-chart singularity.
 * Parameter into: The inverse of the unit reference orientation.
 * Returns: A reader of the principal somersault, tilt and twist angles,
 * radians, by the unit body orientation in the reference's parent coordinates.
 */
export function prepareAirborneTakeoffAngles(
  into: IAutoMovieQuaternion,
): (q: IAutoMovieQuaternion) => IAutoMovieSolveAirborneTakeoff.IAngles {
  const somersaultTurn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AirborneTakeoffAnglesData.LATERAL,
    );
  const tiltTurn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AirborneTakeoffAnglesData.FORWARD,
    );
  return (
    q: IAutoMovieQuaternion,
  ): IAutoMovieSolveAirborneTakeoff.IAngles => {
    const m: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(into, q);
    const long: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      m,
      AirborneTakeoffAnglesData.LONGITUDINAL,
    );
    const tilt: number = -Math.asin(Math.max(-1, Math.min(1, long.x)));
    const somersault: number = Math.atan2(long.z, long.y);
    const degrees: number = 180 / Math.PI;
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(
        somersaultTurn(somersault * degrees),
        tiltTurn(tilt * degrees),
      ),
    );
    const lateral: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(back, m),
      AirborneTakeoffAnglesData.LATERAL,
    );
    return { somersault, tilt, twist: Math.atan2(-lateral.z, lateral.x) };
  };
}
