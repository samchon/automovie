import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read both parts of the body's current pose for a collider query. */
export function readXpbdColliderBodyPose(
  body: AutoMovieEngineXpbdBody,
): IAutoMovieRigidTransform {
  return { position: body.translation(), rotation: body.rotation() };
}
