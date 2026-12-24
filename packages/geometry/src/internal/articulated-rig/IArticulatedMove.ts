import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { IArticulatedMotion } from "./IArticulatedMotion";
import type { TellPose } from "./TellPose";

/**
 * A link's joint motion from its spherical angles or its one-axis travel. With
 * `tell` a turn that the joint does not allow is told and made as asked.
 */
export type IArticulatedMove = (
  rotation: ArticulatedRotation | undefined,
  travel: number | undefined,
  tell?: TellPose,
) => IArticulatedMotion;
