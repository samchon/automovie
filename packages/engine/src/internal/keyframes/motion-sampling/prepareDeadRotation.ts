import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { multiply } from "../../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import { prepareSlerp } from "../../rotation/quaternion/prepareSlerp";

/** Integrate the fixed spatial spin before fading toward the live orientation. */
export function prepareDeadRotation(
  from: IAutoMovieQuaternion,
  spin: IAutoMovieVector3,
): (
  seconds: number,
  to: IAutoMovieQuaternion,
  fade: number,
) => IAutoMovieQuaternion {
  const speed: number = Math.hypot(spin.x, spin.y, spin.z) / DEG2RAD;
  const about: (degrees: number) => IAutoMovieQuaternion =
    prepareAxisAngle(spin);
  return (
    seconds: number,
    to: IAutoMovieQuaternion,
    fade: number,
  ): IAutoMovieQuaternion =>
    prepareSlerp(multiply(about(speed * seconds), from), to)(fade);
}
