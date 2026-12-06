import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

export function pushXpbdVelocityPair(
  body: AutoMovieEngineXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  body.velocity = addVector3(
    body.velocity,
    scaleVector3(p, sign * body.inverseMass()),
  );
  body.angularVelocity = addVector3(
    body.angularVelocity,
    scaleVector3(
      body.frozenInverseInertia(crossVector3(arm, p)),
      sign,
    ),
  );
}
