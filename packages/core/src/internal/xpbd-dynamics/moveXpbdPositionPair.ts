import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { turnXpbdBody } from "./turnXpbdBody";

export function moveXpbdPositionPair(
  body: AutoMovieCoreXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  const factor: number = sign * body.inverseMass();
  body.center = {
    x: body.center.x + p.x * factor,
    y: body.center.y + p.y * factor,
    z: body.center.z + p.z * factor,
  };
  turnXpbdBody(
    body,
    body.frozenInverseInertia({
      x: arm.y * p.z - arm.z * p.y,
      y: arm.z * p.x - arm.x * p.z,
      z: arm.x * p.y - arm.y * p.x,
    }),
    sign,
  );
}
