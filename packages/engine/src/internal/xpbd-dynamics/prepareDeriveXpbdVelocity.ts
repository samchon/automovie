import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";

/** Prepare velocity recovery from the corrected poses. */
export function prepareDeriveXpbdVelocity(
  h: number,
): (body: AutoMovieEngineXpbdBody) => void {
  const perSecond: number = 1 / h;
  return (body) => {
    body.velocity = scaleVector3(
      subtractVector3(body.center, body.previousCenter),
      perSecond,
    );
    const dq: IAutoMovieQuaternion = multiplyQuaternion(
      body.orientation,
      inverseQuaternion(body.previousOrientation),
    );
    const sign: number = dq.w < 0 ? -1 : 1;
    body.angularVelocity = {
      x: (2 * sign * dq.x) / h,
      y: (2 * sign * dq.y) / h,
      z: (2 * sign * dq.z) / h,
    };
  };
}
