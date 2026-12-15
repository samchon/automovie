import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read a body's generalized inverse mass along a constraint direction. */
export function readXpbdConstraintWeight(
  body: AutoMovieCoreXpbdBody | null,
  n: IAutoMovieVector3,
  arm?: IAutoMovieVector3,
): number {
  if (body === null || !body.dynamic) return 0;
  if (arm === undefined) {
    const inv: IAutoMovieVector3 = body.frozenInverseInertia(n);
    return n.x * inv.x + n.y * inv.y + n.z * inv.z;
  }
  const rx: number = arm.y * n.z - arm.z * n.y;
  const ry: number = arm.z * n.x - arm.x * n.z;
  const rz: number = arm.x * n.y - arm.y * n.x;
  const inv: IAutoMovieVector3 = body.frozenInverseInertia({
    x: rx,
    y: ry,
    z: rz,
  });
  return body.inverseMass() + (rx * inv.x + ry * inv.y + rz * inv.z);
}
