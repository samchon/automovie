import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";

/**
 * Lay a movement of the trunk over a support that moves the root itself.
 *
 * @param support What the support states of the root. A velocity that nobody knows stays unknown.
 * @param entry The root that the trunk moves from.
 * @param trunk The root that the trunk states as if nothing else moved it.
 */
export function layTrunkOver<Support extends Pick<ITravelPose, "root" | "velocity" | "angularVelocity">>(
  support: Support,
  entry: Frame,
  trunk: { readonly frame: Frame; readonly velocity?: Vector; readonly angularVelocity?: Vector },
): Support {
  const turn: Frame["rotation"] = Q.normalize(Q.multiply(support.root.rotation, Q.inverse(entry.rotation)));
  const offset: Vector = Q.rotateVector(turn, V.subtract(trunk.frame.position, entry.position));
  return {
    ...support,
    root: Rigid.prepareCompose(support.root)(Rigid.prepareRelative(entry)(trunk.frame)),
    velocity: support.velocity && V.add(V.add(support.velocity, V.cross(support.angularVelocity, offset)),
      trunk.velocity ? Q.rotateVector(turn, trunk.velocity) : { x: 0, y: 0, z: 0 }),
    angularVelocity: trunk.angularVelocity
      ? V.add(support.angularVelocity, Q.rotateVector(turn, trunk.angularVelocity)) : support.angularVelocity,
  };
}
