import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

export function pushXpbdVelocityPair(
  body: AutoMovieCoreXpbdBody,
  p: IAutoMovieVector3,
  arm: IAutoMovieVector3,
  sign: number,
): void {
  if (!body.dynamic) return;
  const factor: number = sign * body.inverseMass();
  body.velocity = {
    x: body.velocity.x + p.x * factor,
    y: body.velocity.y + p.y * factor,
    z: body.velocity.z + p.z * factor,
  };
  const dw: IAutoMovieVector3 = body.frozenInverseInertia({
    x: arm.y * p.z - arm.z * p.y,
    y: arm.z * p.x - arm.x * p.z,
    z: arm.x * p.y - arm.y * p.x,
  });
  body.angularVelocity = {
    x: body.angularVelocity.x + dw.x * sign,
    y: body.angularVelocity.y + dw.y * sign,
    z: body.angularVelocity.z + dw.z * sign,
  };
}
