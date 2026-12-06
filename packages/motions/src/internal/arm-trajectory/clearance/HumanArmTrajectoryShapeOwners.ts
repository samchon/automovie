import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryShapeOwnersOwner } from "./HumanArmTrajectoryShapeOwnersOwner";

/**
 * Each collider shape's segment, in the order `HumanArmShapes.prepareColliders` places
 * the shapes.
 * Parameter colliders: The frame's colliders (`IAutoMovieMotionHumanArmGeometry.IFrame.colliders`).
 * Returns: The segment of the arm each shape rides on, shape by shape.
 */
export function HumanArmTrajectoryShapeOwners(
  colliders: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"],
): HumanArmTrajectoryShapeOwnersOwner[] {
  const out: HumanArmTrajectoryShapeOwnersOwner[] = [];
  for (const col of colliders)
    for (let s: number = 0; s < col.shapes.length; ++s) out.push(col.owner);
  return out;
}
