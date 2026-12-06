import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { prepareDeriveXpbdVelocity } from "./prepareDeriveXpbdVelocity";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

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
    body.velocity = addVector3(
      body.velocity,
      scaleVector3(
        addVector3(
          scaleVector3(gravity, body.gravityScale),
          m > 0 ? scaleVector3(body.force, 1 / m) : { x: 0, y: 0, z: 0 },
        ),
        h,
      ),
    );
    const spin: IAutoMovieVector3 = body.angularVelocity;
    body.angularVelocity = addVector3(
      spin,
      scaleVector3(
        body.inverseInertia(
          subtractVector3(
            body.torque,
            crossVector3(spin, body.worldInertia(spin)),
          ),
        ),
        h,
      ),
    );
    body.center = addVector3(body.center, scaleVector3(body.velocity, h));
    const w: IAutoMovieVector3 = scaleVector3(
      body.angularVelocity,
      half,
    );
    const q: IAutoMovieQuaternion = body.orientation;
    body.orientation = advanceXpbdOrientation(q, w);
  };
}
