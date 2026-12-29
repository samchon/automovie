import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { ITurn } from "./ITurn";
import type { IWindup } from "./IWindup";
import { windProfile } from "./windProfile";

/**
 * Add what winds the turning of a flight up and lets it run out to how a root is turned at a second,
 * and ease away any residual borne angular acceleration at the unloaded flight edge.
 *
 * Both profiles share five uniform C² cubic pieces on `[0, 1]`, keeping the exact `16/81` peak
 * windup excursion at `u = 2/3` while allowing Hermite attitude fitting to match zero contact
 * torque at the unloaded flight edge.
 */
export function windRoot(
  windups: readonly IWindup[],
  second: number,
  turn: ITurn,
): ITurn {
  const { fromAxisAngleVector, multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const { addScaled, length: vecLength, scale } = AutoMovieGeometryVector3;
  const radPerDeg: number = AutoMovieGeometryMath.radians(1);
  let { rotation, angular } = turn;
  for (const { edge, sign, length, lack, accel } of windups) {
    const u: number = 1 - (sign * (second - edge)) / length;
    if (u <= 0 || u > 1) continue;
    const { way, speed, easeWay, easeSpeed } = windProfile(u);
    if (vecLength(lack) > 0) {
      const by = fromAxisAngleVector(scale(lack, -sign * length * way * radPerDeg));
      rotation = multiply(by, rotation);
      angular = addScaled(rotateVector(by, angular), lack, speed);
    }
    if (vecLength(accel) > 0) {
      const by = fromAxisAngleVector(scale(accel, length * length * easeWay * radPerDeg));
      rotation = multiply(by, rotation);
      angular = addScaled(rotateVector(by, angular), accel, sign * length * easeSpeed);
    }
  }
  return { rotation, angular };
}
