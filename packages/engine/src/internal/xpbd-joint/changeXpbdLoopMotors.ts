import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import type { IXpbdLoopMotorsChange } from "./IXpbdLoopMotorsChange";
import type { IXpbdLoopMotorsImpulse } from "./IXpbdLoopMotorsImpulse";

/**
 * One body's anchor velocity and angular velocity change under the impulses,
 * taken with `sign`.
 */
export function changeXpbdLoopMotors(
  body: AutoMovieEngineXpbdBody,
  arm: IAutoMovieVector3,
  impulse: IXpbdLoopMotorsImpulse,
  sign: number,
): IXpbdLoopMotorsChange {
  if (!body.dynamic)
    return { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } };
  const spin: IAutoMovieVector3 = scaleVector3(
    body.frozenInverseInertia(
      addVector3(
        crossVector3(arm, impulse.point),
        impulse.angular,
      ),
    ),
    sign,
  );
  return {
    linear: addVector3(
      scaleVector3(impulse.point, sign * body.inverseMass()),
      crossVector3(spin, arm),
    ),
    angular: spin,
  };
}
