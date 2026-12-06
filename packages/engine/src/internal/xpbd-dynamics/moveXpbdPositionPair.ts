import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { turnXpbdBody } from "./turnXpbdBody";
import { add as addVector3 } from "../vectors/vector3/add";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

export function moveXpbdPositionPair(
  body: AutoMovieEngineXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  body.center = addVector3(
    body.center,
    scaleVector3(p, sign * body.inverseMass()),
  );
  turnXpbdBody(
    body,
    body.frozenInverseInertia(crossVector3(arm, p)),
    sign,
  );
}
