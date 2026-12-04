import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Prepare velocity recovery from the corrected poses. */
export function prepareDeriveXpbdVelocity(
  h: number,
): (body: AutoMovieEngineXpbdBody) => void {
  const perSecond: number = 1 / h;
  return (body) => {
    body.velocity = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(body.center, body.previousCenter),
      perSecond,
    );
    const dq: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      body.orientation,
      AutoMovieEngineQuaternion.inverse(body.previousOrientation),
    );
    const sign: number = dq.w < 0 ? -1 : 1;
    body.angularVelocity = {
      x: (2 * sign * dq.x) / h,
      y: (2 * sign * dq.y) / h,
      z: (2 * sign * dq.z) / h,
    };
  };
}
