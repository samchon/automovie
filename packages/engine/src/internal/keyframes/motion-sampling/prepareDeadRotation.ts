import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/** Integrate the fixed spatial spin before fading toward the live orientation. */
export function prepareDeadRotation(
  from: IAutoMovieQuaternion,
  spin: IAutoMovieVector3,
): (
  seconds: number,
  to: IAutoMovieQuaternion,
  fade: number,
) => IAutoMovieQuaternion {
  const speed =
    Math.hypot(spin.x, spin.y, spin.z) / AutoMovieEngineQuaternion.DEG2RAD;
  const about = AutoMovieEngineQuaternion.prepareAxisAngle(spin);
  return (seconds, to, fade) =>
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.multiply(about(speed * seconds), from),
      to,
    )(fade);
}
