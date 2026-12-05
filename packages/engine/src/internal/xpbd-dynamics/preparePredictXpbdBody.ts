import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareDeriveXpbdVelocity } from "./prepareDeriveXpbdVelocity";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";

/** Prepare prediction before the substep's position passes. */
export function preparePredictXpbdBody(
  gravity: IAutoMovieVector3,
  h: number,
  derive: (body: AutoMovieEngineXpbdBody) => void = prepareDeriveXpbdVelocity(h),
): (body: AutoMovieEngineXpbdBody) => void {
  const half: number = 0.5 * h;
  return (body) => {
    body.previousCenter = { ...body.center };
    body.previousOrientation = { ...body.orientation };
    if (!body.dynamic) {
      if (body.next !== undefined) {
        body.place(body.next.position, body.next.rotation);
        body.next = undefined;
      }
      derive(body);
      return;
    }
    const m: number = body.mass();
    body.velocity = AutoMovieEngineVector3.add(
      body.velocity,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(gravity, body.gravityScale),
          m > 0 ? AutoMovieEngineVector3.scale(body.force, 1 / m) : { x: 0, y: 0, z: 0 },
        ),
        h,
      ),
    );
    const spin: IAutoMovieVector3 = body.angularVelocity;
    body.angularVelocity = AutoMovieEngineVector3.add(
      spin,
      AutoMovieEngineVector3.scale(
        body.inverseInertia(
          AutoMovieEngineVector3.subtract(
            body.torque,
            AutoMovieEngineVector3.cross(spin, body.worldInertia(spin)),
          ),
        ),
        h,
      ),
    );
    body.center = AutoMovieEngineVector3.add(body.center, AutoMovieEngineVector3.scale(body.velocity, h));
    const w: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      body.angularVelocity,
      half,
    );
    const q: IAutoMovieQuaternion = body.orientation;
    body.orientation = advanceXpbdOrientation(q, w);
  };
}
