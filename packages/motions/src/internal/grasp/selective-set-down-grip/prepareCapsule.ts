import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IHumanColliderPlacementPlaced,
} from "../../collider-placement/IHumanColliderPlacementPlaced";
import type { ICapsule } from "./ICapsule";
import { Y } from "./Y";

/**
 * Prepare to read a phalanx's capsule from a hand's placed colliders.
 */
export function prepareCapsule(
  parts: readonly IHumanColliderPlacementPlaced[],
): (bone: AutoMovieHumanoidBone) => ICapsule {
  return (bone: AutoMovieHumanoidBone): ICapsule => {
    // Every phalanx has a capsule collider (`HumanColliderPlacement`).
    const part: IHumanColliderPlacementPlaced = parts.find(
      (p): boolean => p.bone === bone,
    )!;
    const shape: IAutoMoviePhysicalShapeCapsule = part.shapes.find(
      (s): s is IAutoMoviePhysicalShapeCapsule => s.kind === "capsule",
    )!;
    const frame: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(part.pose)(shape.transform);
    return {
      centre: frame.position,
      axis: AutoMovieEngineQuaternion.rotateVector(frame.rotation, Y),
      radius: shape.radius,
      halfLength: shape.halfLength,
    };
  };
}
