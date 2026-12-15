import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read both parts of the body's current pose for a collider query. */
export function readXpbdColliderBodyPose(
  body: AutoMovieCoreXpbdBody,
): IAutoMovieRigidTransform {
  return { position: body.translation(), rotation: body.rotation() };
}
